import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import config from "./config.js";
import authenticate from "./middlewares/auth.js";
import resumeRoutes from "./routes/resume.route.js";
import errorHandler from "./middlewares/errorHandler.js";
import authRoutes from "./routes/auth.route.js";

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", config.trustProxy);

app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
  }),
);

app.use(
  cors({
    origin: config.allowedOrigin,
    methods: ["GET", "POST"],
    allowedHeaders: ["Authorization", "Content-Type"],
  }),
);

app.use(express.json({ limit: config.jsonBodyLimit }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  max: 300,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

app.use("/api", apiLimiter);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many authentication attempts. Try again later." },
});

app.get("/health", (req, res) => {
  res.json({
    success: true,
    status: "OK",
  });
});

app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/resumes", authenticate, resumeRoutes);

app.use(errorHandler);

export default app;
