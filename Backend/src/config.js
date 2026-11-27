import dotenv from "dotenv";
dotenv.config();

import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const config = {
  port: Number(process.env.PORT || 5000),

  nodeEnv: process.env.NODE_ENV || "development",

  // Keep the API bootable in a fresh local checkout. Deployments can still
  // provide their mounted resume directory through RESUME_DIRECTORY.
  resumeDirectory: path.resolve(process.env.RESUME_DIRECTORY || path.join(__dirname, "../resumes")),

  jwtSecret: process.env.JWT_SECRET || "",

  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "8h",

  allowedOrigin: (process.env.ALLOWED_ORIGIN || "http://localhost:5173").trim().replace(/\/$/, ""),

  maxPageSize: Number(process.env.MAX_PAGE_SIZE || 100),

  jsonBodyLimit: process.env.JSON_BODY_LIMIT || "256kb",

  trustProxy: Number(process.env.TRUST_PROXY || 1),

  mongoUri: process.env.MONGODB_URI,

  mongoDbName: process.env.MONGODB_DB_NAME || "luminoid_ats",

  indexOnStartup: process.env.INDEX_ON_STARTUP !== "false",
};

if (!config.jwtSecret || !config.mongoUri) {
  throw new Error("JWT_SECRET and MONGODB_URI must be configured");
}

export default config;
