import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import config from "../config.js";
import { getResumeText, extractTextFromBuffer } from "./resumeText.service.js";
import { PARSER_VERSION, parseResumeProfile } from "./atsMatcher.service.js";
import { getResumeCollection, isMongoConfigured } from "./mongo.service.js";

const ALLOWED_EXTENSIONS = new Set([".pdf", ".doc", ".docx"]);
let lastSync = null;
let syncPromise = null;

async function fileHash(filePath) {
  return crypto.createHash("sha256").update(await fs.readFile(filePath)).digest("hex");
}

export async function syncResumeIndex({ force = false } = {}) {
  if (!isMongoConfigured()) return { enabled: false, indexed: 0, skipped: 0, failed: 0 };
  if (syncPromise) return syncPromise;
  syncPromise = (async () => {
    const collection = await getResumeCollection();
    let entries;
    try {
      entries = await fs.readdir(config.resumeDirectory, { withFileTypes: true });
    } catch (error) {
      // Local development may use the MongoDB index without having the
      // deployment-only resume mount. Do not make every API request fail.
      if (error.code === "ENOENT" || error.code === "ENOTDIR") {
        lastSync = { completedAt: new Date(), indexed: 0, skipped: 0, failed: 0, filesystemUnavailable: true };
        return { enabled: true, ...lastSync };
      }
      throw error;
    }
    const hasResumeFiles = entries.some((entry) => entry.isFile() && ALLOWED_EXTENSIONS.has(path.extname(entry.name).toLowerCase()));
    if (!hasResumeFiles) {
      // An empty mount is the same development condition as a missing mount:
      // preserve the shared index instead of marking every record deleted.
      lastSync = { completedAt: new Date(), indexed: 0, skipped: 0, failed: 0, filesystemUnavailable: true };
      return { enabled: true, ...lastSync };
    }
    let indexed = 0; let skipped = 0; let failed = 0;
    const seen = new Set();
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const extension = path.extname(entry.name).toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(extension)) continue;
      const filePath = path.resolve(config.resumeDirectory, entry.name);
      const stats = await fs.stat(filePath);
      const hash = await fileHash(filePath);
      seen.add(entry.name);
      const existing = await collection.findOne(
        { filename: entry.name },
        { projection: { contentHash: 1, parserVersion: 1, status: 1, source: 1, isManualUpload: 1, candidateName: 1, contact: 1, uploadedBy: 1 } }
      );
      if (!force && existing?.contentHash === hash && existing.parserVersion === PARSER_VERSION && existing.status === "ready") { skipped += 1; continue; }
      
      const isManual = Boolean(existing?.isManualUpload || existing?.source === "manual");
      const manualOverrides = isManual ? {
        source: "manual",
        isManualUpload: true,
        ...(existing.uploadedBy ? { uploadedBy: existing.uploadedBy } : {}),
      } : {};

      await collection.updateOne(
        { filename: entry.name },
        {
          $set: {
            filename: entry.name,
            extension: extension.slice(1),
            size: stats.size,
            modifiedAt: stats.mtime,
            contentHash: hash,
            status: "processing",
            ...manualOverrides,
            updatedAt: new Date()
          },
          $setOnInsert: { createdAt: new Date() }
        },
        { upsert: true }
      );
      try {
        const text = await getResumeText(filePath, stats.mtime.toISOString());
        const profile = parseResumeProfile(text);
        if (isManual) {
          if (existing.candidateName) profile.candidateName = existing.candidateName;
          if (existing.contact?.email) profile.contact = { ...profile.contact, email: existing.contact.email };
          if (existing.contact?.phone) profile.contact = { ...profile.contact, phone: existing.contact.phone };
        }
        await collection.updateOne(
          { filename: entry.name },
          { $set: { ...profile, ...manualOverrides, status: "ready", indexedAt: new Date(), error: null, updatedAt: new Date() }, $unset: { text: "", normalizedText: "" } },
        );
        indexed += 1;
      } catch (error) {
        failed += 1;
        await collection.updateOne({ filename: entry.name }, { $set: { status: "failed", error: error.message, updatedAt: new Date() } });
      }
    }
    // Re-index manual uploads if force is enabled or if parser version is outdated
    const manualUploads = await collection.find({
      $or: [{ source: "manual" }, { isManualUpload: true }],
      status: "ready",
      ...(force ? {} : { parserVersion: { $ne: PARSER_VERSION } }),
    }).toArray();

    for (const manualDoc of manualUploads) {
      if (manualDoc.fileData) {
        try {
          let buffer = manualDoc.fileData;
          if (buffer.buffer instanceof ArrayBuffer) buffer = Buffer.from(buffer.buffer);
          else if (!Buffer.isBuffer(buffer)) buffer = Buffer.from(buffer);
          const ext = `.${manualDoc.extension || path.extname(manualDoc.filename).replace(".", "")}`;
          const text = await extractTextFromBuffer(buffer, ext, manualDoc.filename);
          const profile = parseResumeProfile(text);
          await collection.updateOne(
            { _id: manualDoc._id },
            {
              $set: {
                ...profile,
                parserVersion: PARSER_VERSION,
                searchText: profile.searchText || text || manualDoc.filename,
                updatedAt: new Date(),
              },
            }
          );
        } catch (e) {
          // Keep existing parsed profile if re-parsing encounters an issue
        }
      }
    }

    // Only mark server filesystem files as deleted if they disappeared from the mount,
    // preserving manually uploaded database resumes.
    await collection.updateMany(
      {
        filename: { $nin: [...seen] },
        source: { $ne: "manual" },
        isManualUpload: { $ne: true },
        status: { $ne: "deleted" },
      },
      { $set: { status: "deleted", updatedAt: new Date() } }
    );
    lastSync = { completedAt: new Date(), indexed, skipped, failed };
    return { enabled: true, ...lastSync };
  })().finally(() => { syncPromise = null; });
  return syncPromise;
}

export function getIndexStatus() {
  return { enabled: isMongoConfigured(), syncing: Boolean(syncPromise), lastSync };
}
