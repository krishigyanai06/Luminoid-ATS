import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import config from "../config.js";
import { getResumeText, extractTextFromBuffer } from "../services/resumeText.service.js";
import { contactMatchesQuery, isResumeEligible, parseContactQuery, parseJobDescription, parseResumeProfile, rankResume } from "../services/atsMatcher.service.js";
import { getResumeCollection, isMongoConfigured } from "../services/mongo.service.js";
import { getIndexStatus, syncResumeIndex } from "../services/resumeIndex.service.js";

const ALLOWED_EXTENSIONS = new Set([
  ".pdf",
  ".doc",
  ".docx",
]);

const CONTENT_TYPES = {
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

function isAllowedFile(filename) {
  const extension = path.extname(filename).toLowerCase();
  return ALLOWED_EXTENSIONS.has(extension);
}

function normalizedFilter(value) {
  return String(value || "").trim().toLowerCase();
}

function filterTerms(value) {
  return [...new Set(String(value || "").split(",").map(normalizedFilter).filter(Boolean))];
}

function profileMatchesFilters(profile, filters) {
  if (!profile) return false;
  const location = normalizedFilter(profile.location);
  const searchable = normalizedFilter([
    profile.searchText,
    profile.candidateName,
    ...(profile.skills || []),
    ...(profile.educationDetails || []),
  ].filter(Boolean).join(" "));
  if (filters.location && !location.includes(filters.location) && !searchable.includes(filters.location)) return false;
  if (filters.education && normalizedFilter(profile.education) !== filters.education && !searchable.includes(filters.education)) return false;
  if (filters.minYears !== null && (profile.years === null || profile.years === undefined || Number(profile.years) < filters.minYears)) return false;
  if (filters.skills.some((skill) => !searchable.includes(skill))) return false;
  return true;
}

function resumeProfileFromRecord(record) {
  return {
    candidateName: record.candidateName || null,
    contact: record.contact || { email: record.email || null, phone: record.phone || null },
    searchText: record.searchText || "",
    skills: record.skills || [],
    education: record.education || null,
    educationDetails: record.educationDetails || [],
    location: record.location || null,
    years: record.years ?? null,
  };
}

function resumeFileFromRecord(record) {
  return {
    id: record.filename,
    name: record.filename,
    extension: record.extension,
    size: record.size || 0,
    modifiedAt: new Date(record.modifiedAt || record.updatedAt || Date.now()).toISOString(),
    downloadUrl: `/api/resumes/${encodeURIComponent(record.filename)}/download`,
    source: record.source || (record.isManualUpload ? "manual" : "server"),
    isManualUpload: Boolean(record.isManualUpload || record.source === "manual"),
    uploadedBy: record.uploadedBy || null,
    profile: resumeProfileFromRecord(record),
  };
}

function resolveSafeFilePath(filename) {
  const safeName = path.basename(filename);

  const filePath = path.resolve(
    config.resumeDirectory,
    safeName
  );

  const relativePath = path.relative(
    config.resumeDirectory,
    filePath
  );

  if (
    relativePath.startsWith("..") ||
    path.isAbsolute(relativePath)
  ) {
    throw new Error("Invalid file path");
  }

  return filePath;
}

async function listResumeFiles({ type = "" } = {}) {
  let entries;
  try {
    entries = await fs.readdir(config.resumeDirectory, { withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") return [];
    throw error;
  }
  const files = [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const filename = entry.name;
    const extension = path.extname(filename).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(extension) || (type && extension !== `.${type}`)) continue;
    const filePath = resolveSafeFilePath(filename);
    const stats = await fs.stat(filePath);
    files.push({
      id: filename,
      name: filename,
      extension: extension.replace(".", ""),
      size: stats.size,
      modifiedAt: stats.mtime.toISOString(),
      downloadUrl: `/api/resumes/${encodeURIComponent(filename)}/download`,
      filePath,
    });
  }
  return files;
}

async function listIndexedResumeFiles({ type = "", includeDeleted = false } = {}) {
  if (!isMongoConfigured()) return [];
  const collection = await getResumeCollection();
  const records = await collection.find({
    status: includeDeleted ? { $in: ["ready", "deleted"] } : "ready",
    ...(type ? { extension: type } : {}),
  }).toArray();
  return records.map((record) => ({
    id: record.filename,
    name: record.filename,
    extension: record.extension,
    size: record.size || 0,
    modifiedAt: new Date(record.modifiedAt || record.updatedAt || Date.now()).toISOString(),
    downloadUrl: `/api/resumes/${encodeURIComponent(record.filename)}/download`,
  }));
}

export async function getResumes(req, res, next) {
  try {
    let {
      page = 1,
      limit = 20,
      search = "",
      type = "",
      location = "",
      education = "",
      minYears = "",
      skills = "",
      source = "",
    } = req.query;

    page = Math.max(Number(page) || 1, 1);

    limit = Math.min(
      Math.max(Number(limit) || 20, 1),
      config.maxPageSize
    );

    search = String(search).trim().toLowerCase();

    type = String(type).trim().toLowerCase();
    const sourceFilter = String(source || "").trim().toLowerCase();
    location = normalizedFilter(location);
    education = normalizedFilter(education);
    const parsedMinYears = minYears === "" ? null : Number(minYears);
    const filters = {
      location,
      education,
      minYears: Number.isFinite(parsedMinYears) && parsedMinYears >= 0 ? parsedMinYears : null,
      skills: filterTerms(skills),
    };

    if (
      type &&
      !["pdf", "doc", "docx"].includes(type)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid document type",
      });
    }

    const hasProfileFilters = Boolean(filters.location || filters.education || filters.minYears !== null || filters.skills.length);
    let files = await listResumeFiles({ type });
    // A local Vite session may have access to the shared MongoDB index but not
    // the production resume volume. Keep the normal filesystem path preferred,
    // then fall back to indexed metadata for development/search visibility.
    if (isMongoConfigured()) {
      const collection = await getResumeCollection();
      if (!files.length || hasProfileFilters) {
        await syncResumeIndex();
        const records = await collection.find({
          status: "ready",
          ...(type ? { extension: type } : {}),
        }, { projection: { fileData: 0 } }).toArray();
        files = records.map(resumeFileFromRecord);
      } else {
        // When filesystem files are present, also seamlessly include manual database uploads
        const manualRecords = await collection.find({
          status: "ready",
          $or: [{ source: "manual" }, { isManualUpload: true }],
          ...(type ? { extension: type } : {}),
        }, { projection: { fileData: 0 } }).toArray();

        if (manualRecords.length > 0) {
          const manualFiles = manualRecords.map(resumeFileFromRecord);
          const existingNames = new Set(files.map((f) => f.name));
          for (const mf of manualFiles) {
            if (!existingNames.has(mf.name)) {
              files.push(mf);
            }
          }
        }
      }
    }
    if (!files.length && !isMongoConfigured()) files = await listIndexedResumeFiles({
      type,
      includeDeleted: ["localhost", "127.0.0.1", "::1"].includes(req.hostname),
    });

    if (sourceFilter === "manual") {
      files = files.filter((file) => Boolean(file.isManualUpload || file.source === "manual"));
    } else if (sourceFilter === "server" || sourceFilter === "system") {
      files = files.filter((file) => !file.isManualUpload && file.source !== "manual");
    }

    const contactQuery = parseContactQuery(search);
    if (search) {
      if (contactQuery && isMongoConfigured()) {
        // Contact fields are extracted into the index, so an identifier search
        // is exact and cannot turn into a fuzzy/multi-resume filename search.
        await syncResumeIndex();
        const collection = await getResumeCollection();
        const records = await collection.find({
          status: "ready",
          ...(type ? { extension: type } : {}),
        }, { projection: { fileData: 0 } }).toArray();
        files = records.filter((record) => contactMatchesQuery(record, contactQuery)).map(resumeFileFromRecord);
      } else {
        if (contactQuery) {
          const matchedFiles = [];
          for (const file of files) {
            try {
              const text = file.text || await getResumeText(file.filePath, file.modifiedAt);
              if (contactMatchesQuery(parseResumeProfile(text), contactQuery)) matchedFiles.push(file);
            } catch (error) {
              // Ignore files that cannot be parsed during an identifier search.
            }
          }
          files = matchedFiles;
        } else {
          files = files.filter((file) => file.name.toLowerCase().includes(search));
        }
      }
    }

    if (hasProfileFilters) {
      const filteredFiles = [];
      for (const file of files) {
        try {
          const profile = file.profile || parseResumeProfile(file.text || await getResumeText(file.filePath, file.modifiedAt));
          if (profileMatchesFilters(profile, filters)) filteredFiles.push(file);
        } catch (error) {
          // A file without readable text cannot satisfy profile-based filters.
        }
      }
      files = filteredFiles;
    }

    // Latest modified files first
    files.sort(
      (a, b) =>
        new Date(b.modifiedAt) -
        new Date(a.modifiedAt)
    );

    const total = files.length;

    const totalPages = Math.ceil(
      total / limit
    );

    const startIndex = (page - 1) * limit;

    const paginatedFiles = files.slice(
      startIndex,
      startIndex + limit
    ).map(({ filePath, ...file }) => file);

    return res.json({
      success: true,
      data: paginatedFiles,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage:
          page < totalPages,
        hasPreviousPage:
          page > 1,
      },
      query: contactQuery ? {
        mode: "exact",
        type: contactQuery.type,
        found: files.length > 0,
      } : null,
    });
  } catch (error) {
    next(error);
  }
}

export async function matchResumes(req, res, next) {
  try {
    const { query = "", type = "", source = "" } = req.body || {};
    const sourceFilter = String(source || "").trim().toLowerCase();
    if (!String(query).trim()) {
      return res.json({
        success: true,
        data: [],
        query: { requiredSkills: [], preferredSkills: [], keywords: [] },
        pagination: { page: 1, limit: 10, total: 0, totalPages: 0, hasNextPage: false, hasPreviousPage: false }
      });
    }
    if (String(query).length > 10000) return res.status(400).json({ success: false, message: "Search query must be 10,000 characters or fewer" });
    if (type && !["pdf", "doc", "docx"].includes(String(type).toLowerCase())) return res.status(400).json({ success: false, message: "Invalid document type" });

    // Ranking is a shortlist operation.  Keep the full corpus private to the
    // matcher and return only the ten strongest relevant candidates.
    const safeLimit = 10;
    const safePage = 1;
    const contactQuery = parseContactQuery(query);
    const job = parseJobDescription(query);
    let files;
    if (isMongoConfigured()) {
      const syncResult = await syncResumeIndex();
      const collection = await getResumeCollection();
      const useLocalIndexedFallback = syncResult.filesystemUnavailable && ["localhost", "127.0.0.1", "::1"].includes(req.hostname);
      const records = await collection.find(
        { status: useLocalIndexedFallback ? { $in: ["ready", "deleted"] } : "ready", ...(type ? { extension: String(type).toLowerCase() } : {}) },
        { projection: { fileData: 0 } }
      ).toArray();
      files = records.map((record) => ({
        id: record.filename,
        name: record.filename,
        extension: record.extension,
        size: record.size,
        modifiedAt: new Date(record.modifiedAt).toISOString(),
        text: record.text,
        searchText: record.searchText,
        source: record.source || (record.isManualUpload ? "manual" : "server"),
        isManualUpload: Boolean(record.isManualUpload || record.source === "manual"),
        uploadedBy: record.uploadedBy || null,
        profile: {
          candidateName: record.candidateName || null,
          contact: record.contact || { email: record.email || null, phone: record.phone || null },
          summary: record.summary || null,
          skills: record.skills || [],
          experience: record.experience || [],
          experienceMentions: record.experienceMentions || [],
          employment: record.employment || [],
          education: record.educationDetails || record.education || null,
          location: record.location || null,
          years: record.years ?? null,
        },
      }));
    } else {
      files = await listResumeFiles({ type: String(type).toLowerCase() });
    }

    if (sourceFilter === "manual") {
      files = files.filter((file) => Boolean(file.isManualUpload || file.source === "manual"));
    } else if (sourceFilter === "server" || sourceFilter === "system") {
      files = files.filter((file) => !file.isManualUpload && file.source !== "manual");
    }

    if (contactQuery) {
      const matches = [];
      for (const file of files) {
        try {
          const text = file.text || file.searchText || await getResumeText(file.filePath, file.modifiedAt);
          const profile = file.profile || parseResumeProfile(text);
          if (!contactMatchesQuery(profile, contactQuery)) continue;
          matches.push({
            ...file,
            text,
            profile,
            matchScore: 100,
            matchedSkills: [],
            missingSkills: [],
            matchDetails: { contact: true, contactType: contactQuery.type },
          });
        } catch (error) {
          // An unreadable resume cannot be proven to match an identifier.
        }
      }
      const data = matches.slice(0, 1).map(({ filePath, text, ...file }) => file);
      return res.json({
        success: true,
        data,
        query: { contactType: contactQuery.type, contact: contactQuery.value },
        pagination: { page: safePage, limit: 1, total: data.length, totalPages: data.length ? 1 : 0, hasNextPage: false, hasPreviousPage: false },
      });
    }

    const ranked = [];
    for (const file of files) {
      try {
        const text = file.text || file.searchText || await getResumeText(file.filePath, file.modifiedAt);
        const candidate = { ...file, text };
        if (!isResumeEligible(candidate, job)) continue;
        ranked.push({ ...rankResume(candidate, job), profile: file.profile || parseResumeProfile(text) });
      } catch (error) {
        ranked.push({ ...file, matchScore: 0, matchedSkills: [], missingSkills: job.requiredSkills, extractionError: "Text extraction failed" });
      }
    }
    ranked.sort((a, b) => b.matchScore - a.matchScore || new Date(b.modifiedAt) - new Date(a.modifiedAt));
    const relevant = ranked.filter((resume) => resume.matchScore > 0
      && (!job.years || resume.matchDetails?.experienceMatched)
      && (!job.location || resume.matchDetails?.location)
      && (!job.education || resume.matchDetails?.education));
    const data = relevant.slice(0, safeLimit).map(({ filePath, text, ...file }) => file);
    const total = data.length;
    return res.json({ success: true, data, query: { requiredSkills: job.requiredSkills, preferredSkills: job.preferredSkills, requiredTerms: job.requiredTerms, preferredTerms: job.preferredTerms, keywords: job.keywords, years: job.years, location: job.location, education: job.education }, pagination: { page: safePage, limit: safeLimit, total, totalPages: total ? 1 : 0, hasNextPage: false, hasPreviousPage: false } });
  } catch (error) { next(error); }
}

export async function rebuildResumeIndex(req, res, next) {
  try {
    const force = req.body?.force === true;
    const result = await syncResumeIndex({ force });
    return res.json({ success: true, ...result });
  } catch (error) { next(error); }
}

export async function getResumeIndexStatus(req, res, next) {
  try {
    const status = getIndexStatus();
    let counts = { total: 0, ready: 0, processing: 0, failed: 0, deleted: 0 };
    if (isMongoConfigured()) {
      const collection = await getResumeCollection();
      const grouped = await collection.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]).toArray();
      for (const item of grouped) {
        if (Object.prototype.hasOwnProperty.call(counts, item._id)) counts[item._id] = item.count;
      }
      counts.total = grouped.reduce((sum, item) => sum + item.count, 0);
    }
    return res.json({ success: true, ...status, counts });
  } catch (error) { next(error); }
}

function extractFileBuffer(data) {
  if (!data) return null;
  if (Buffer.isBuffer(data)) return data;
  if (typeof data.value === "function") {
    const val = data.value();
    if (Buffer.isBuffer(val)) return val;
  }
  if (Buffer.isBuffer(data.buffer)) {
    return data.buffer;
  }
  if (data.buffer instanceof ArrayBuffer && data.byteOffset !== undefined && data.byteLength !== undefined) {
    return Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  }
  return Buffer.from(data);
}

export async function downloadResume(req, res, next) {
  try {
    const filename = req.params.filename;

    if (!filename) {
      return res.status(400).json({
        success: false,
        message: "Filename is required",
      });
    }

    if (!isAllowedFile(filename)) {
      return res.status(400).json({
        success: false,
        message:
          "Only PDF, DOC and DOCX files are allowed",
      });
    }

    const isPreview = req.query.preview === "true" || req.query.inline === "true";
    const dispositionType = isPreview ? "inline" : "attachment";
    const safeDownloadName = filename.replace(/["\\\r\n]/g, "_");
    const ext = path.extname(filename).toLowerCase();
    const contentType = CONTENT_TYPES[ext] || "application/octet-stream";

    // 1. First attempt to serve directly from RESUME_DIRECTORY if present on disk
    try {
      const filePath = resolveSafeFilePath(filename);
      const stats = await fs.stat(filePath);
      if (stats.isFile()) {
        res.setHeader("Content-Type", contentType);
        res.setHeader("Content-Disposition", `${dispositionType}; filename="${safeDownloadName}"`);
        res.setHeader("Content-Length", stats.size);
        return res.sendFile(filePath);
      }
    } catch (fsErr) {
      // File not found on disk, fall through to MongoDB lookup
    }

    // 2. Check if the resume exists in MongoDB as a database record with stored fileData
    if (isMongoConfigured()) {
      const collection = await getResumeCollection();
      const record = await collection.findOne({ filename });
      if (record && record.fileData) {
        const fileExt = `.${record.extension || path.extname(filename).replace(".", "")}`.toLowerCase();
        const effectiveContentType = record.contentType || CONTENT_TYPES[fileExt] || contentType;
        const buffer = extractFileBuffer(record.fileData);

        if (buffer && buffer.length > 0) {
          // Reconstitute file on disk into RESUME_DIRECTORY for fast native access
          try {
            const filePath = resolveSafeFilePath(filename);
            await fs.mkdir(path.dirname(filePath), { recursive: true });
            await fs.writeFile(filePath, buffer);
          } catch (writeErr) {
            // Non-critical if filesystem is read-only
          }

          res.setHeader("Content-Type", effectiveContentType);
          res.setHeader("Content-Disposition", `${dispositionType}; filename="${safeDownloadName}"`);
          res.setHeader("Content-Length", buffer.length);
          return res.send(buffer);
        }
      }
    }

    return res.status(404).json({
      success: false,
      message: "Resume file not found",
    });
  } catch (error) {
    if (error.code === "ENOENT") {
      return res.status(404).json({
        success: false,
        message: "Resume not found",
      });
    }

    next(error);
  }
}

export async function uploadResume(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No resume file uploaded. Please select a PDF, DOC, or DOCX file.",
      });
    }

    if (!isMongoConfigured()) {
      return res.status(503).json({
        success: false,
        message: "Database storage is not configured. Cannot store uploaded resume.",
      });
    }

    const { originalname, buffer, size, mimetype } = req.file;
    const extension = path.extname(originalname).toLowerCase();

    if (!ALLOWED_EXTENSIONS.has(extension)) {
      return res.status(400).json({
        success: false,
        message: "Only PDF, DOC, and DOCX files are allowed.",
      });
    }

    const collection = await getResumeCollection();

    // Sanitize filename and ensure uniqueness in the database and filesystem
    const rawBase = path.basename(originalname, extension).replace(/[^a-zA-Z0-9._-]/g, "_");
    const sanitizedBase = rawBase || "resume";
    let targetFilename = `${sanitizedBase}${extension}`;
    let counter = 1;
    while (await collection.findOne({ filename: targetFilename })) {
      targetFilename = `${sanitizedBase}_${counter}${extension}`;
      counter++;
    }

    // Write file directly into RESUME_DIRECTORY so it behaves identically to server resumes
    try {
      const targetPath = resolveSafeFilePath(targetFilename);
      await fs.mkdir(path.dirname(targetPath), { recursive: true });
      await fs.writeFile(targetPath, buffer);
    } catch (fsWriteErr) {
      console.warn(`Filesystem write notice for ${targetFilename}:`, fsWriteErr.message);
    }

    // Extract text and parse candidate profile
    let extractedText = "";
    let profile = {};
    let parseError = null;
    try {
      extractedText = await extractTextFromBuffer(buffer, extension, targetFilename);
      profile = parseResumeProfile(extractedText);
    } catch (err) {
      parseError = err.message;
      console.warn(`Text extraction warning for uploaded file ${targetFilename}:`, err.message);
    }

    // Read optional recruiter-provided candidate details from request body
    const {
      candidateName,
      email,
      phone,
      location,
      skills,
      years,
      education,
    } = req.body || {};

    if (candidateName && String(candidateName).trim()) {
      profile.candidateName = String(candidateName).trim();
    }

    if ((email && String(email).trim()) || (phone && String(phone).trim())) {
      profile.contact = {
        email: email ? String(email).trim() : (profile.contact?.email || null),
        phone: phone ? String(phone).trim() : (profile.contact?.phone || null),
      };
    }

    if (location && String(location).trim()) {
      profile.location = String(location).trim();
    }

    if (skills) {
      const manualSkills = Array.isArray(skills)
        ? skills
        : String(skills).split(",").map((s) => s.trim()).filter(Boolean);
      if (manualSkills.length) {
        profile.skills = [...new Set([...(profile.skills || []), ...manualSkills])];
      }
    }

    if (years !== undefined && years !== "" && !isNaN(Number(years))) {
      profile.years = Number(years);
    }

    if (education && String(education).trim()) {
      profile.education = String(education).trim();
    }

    const contentHash = crypto.createHash("sha256").update(buffer).digest("hex");

    const record = {
      filename: targetFilename,
      extension: extension.replace(".", "").toLowerCase(),
      size,
      modifiedAt: new Date(),
      contentHash,
      status: "ready",
      source: "manual",
      isManualUpload: true,
      fileData: buffer, // Dual-stored in MongoDB database as BSON Binary for maximum durability
      contentType: CONTENT_TYPES[extension] || mimetype || "application/octet-stream",
      uploadedBy: req.user?.username || "Recruiter",
      ...profile,
      searchText: profile.searchText || extractedText || targetFilename,
      error: parseError,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await collection.insertOne(record);

    return res.status(201).json({
      success: true,
      message: "Resume uploaded, saved to directory and indexed successfully",
      data: resumeFileFromRecord(record),
    });
  } catch (error) {
    next(error);
  }
}
