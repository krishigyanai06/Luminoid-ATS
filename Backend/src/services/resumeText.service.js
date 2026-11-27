import fs from "fs/promises";
import path from "path";
import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";

const cache = new Map();

function normalizeText(value) {
  return String(value || "")
    .replace(/\u0000/g, " ")
    .replace(/\r\n?/g, "\n")
    .replace(/-\n(?=\w)/g, "")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter(Boolean)
    .join("\n")
    .trim();
}

function cleanMarkup(value) {
  return normalizeText(String(value || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<!doctype[^>]*>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">"));
}

function validateExtractedText(text, filePath) {
  const value = cleanMarkup(text);
  const letters = (value.match(/[a-z]/gi) || []).length;
  const suspicious = value.length > 80 && letters / value.length < 0.12;
  if (value.length < 20 || suspicious) {
    throw new Error(`Resume text extraction produced unusable content for ${path.basename(filePath)}`);
  }
  return value;
}

export async function extractTextFromBuffer(buffer, extension, filename = "document") {
  const ext = extension.startsWith(".") ? extension.toLowerCase() : `.${extension}`.toLowerCase();

  if (ext === ".pdf") {
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      return validateExtractedText(result.text, filename);
    } finally {
      await parser.destroy().catch(() => {});
    }
  }

  if (ext === ".docx") {
    const result = await mammoth.extractRawText({ buffer });
    return validateExtractedText(result.value, filename);
  }

  if (ext === ".doc") {
    const rawString = buffer.toString("utf8");
    const cleaned = cleanMarkup(rawString);
    if (cleaned.length >= 20) {
      return cleaned;
    }
    throw new Error(`Legacy .doc extraction is unavailable for ${path.basename(filename)}; convert it to .docx or PDF before indexing`);
  }

  throw new Error(`Unsupported file extension: ${ext}`);
}

async function extractText(filePath, extension) {
  const buffer = await fs.readFile(filePath);
  return extractTextFromBuffer(buffer, extension, filePath);
}

export async function getResumeText(filePath, modifiedAt) {
  const cached = cache.get(filePath);
  if (cached && cached.modifiedAt === modifiedAt) return cached.text;

  const text = await extractText(filePath, path.extname(filePath).toLowerCase());
  cache.set(filePath, { modifiedAt, text });
  return text;
}
