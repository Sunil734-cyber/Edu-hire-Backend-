import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { checkDatabaseConnection } from "./config/db";
import { env } from "./config/env";
import { errorHandler } from "./middleware/errorHandler";
import { requestLogger } from "./middleware/requestLogger";
import {
  institutionApplicationsRouter,
  jobApplyRouter,
  teacherApplicationsRouter,
} from "./modules/applications/application.routes";
import { authRouter } from "./modules/auth/auth.routes";
import { institutionRouter } from "./modules/institutions/institution.routes";
import {
  institutionJobsRouter,
  publicJobsRouter,
} from "./modules/jobs/job.routes";
import { teacherRouter } from "./modules/teachers/teacher.routes";

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(",").map((o) => o.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: "1mb" }));
  app.use("/api", requestLogger);

  app.use(
    "/api",
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 300,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  app.get("/api/health", async (_req, res) => {
    try {
      await checkDatabaseConnection();
      res.status(200).json({ status: "ok", database: "connected" });
    } catch {
      res.status(503).json({ status: "degraded", database: "disconnected" });
    }
  });

  app.use("/api/auth", authRouter);
  app.use("/api/institutions", institutionRouter);
  app.use("/api/institution/jobs", institutionJobsRouter);
  app.use("/api/institution", institutionApplicationsRouter);
  app.use("/api/teachers", teacherRouter);
  app.use("/api/teacher/applications", teacherApplicationsRouter);
  app.use("/api/jobs", publicJobsRouter);
  app.use("/api/jobs", jobApplyRouter);

  app.use((_req, res) => {
    res.status(404).json({ success: false, error: "Route not found" });
  });

  app.use(errorHandler);

  return app;
}
