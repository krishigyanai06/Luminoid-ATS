import express from "express";
import path from "path";
import multer from "multer";
import {
  getResumes,
  matchResumes,
  downloadResume,
  uploadResume,
  rebuildResumeIndex,
  getResumeIndexStatus,
} from "../controllers/resume.controller.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024, // 15MB limit
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if ([".pdf", ".doc", ".docx"].includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF, DOC, and DOCX files are allowed"));
    }
  },
});

const router = express.Router();

router.get("/", getResumes);
router.post("/upload", upload.single("file"), uploadResume);
router.post("/match", matchResumes);
router.post("/index/rebuild", rebuildResumeIndex);
router.get("/index/status", getResumeIndexStatus);
router.get("/:filename/download", downloadResume);

export default router;
