import { Router } from "express";
import { z } from "zod";
import { optionalJWT, verifyJWT } from "../../middleware/auth";
import { requireRole } from "../../middleware/requireRole";
import { validateBody } from "../../middleware/validate";
import {
  createInstitutionJobController,
  deleteInstitutionJobController,
  duplicateInstitutionJobController,
  getInstitutionMetricsController,
  getPublicJobController,
  listInstitutionJobsController,
  listPublicJobsController,
  updateInstitutionJobController,
  updateInstitutionJobStatusController,
} from "./job.controller";

const jobSchema = z.object({
  title: z.string().min(1),
  department: z.string().min(1),
  employmentType: z
    .enum([
      "Full-time",
      "Part-time",
      "Contract",
      "Visiting / Adjunct",
      "Internship",
    ])
    .default("Full-time"),
  workMode: z.enum(["On-site", "Hybrid", "Remote"]).default("On-site"),
  location: z.string().min(1),
  salaryRange: z.string().optional(),
  experienceLevel: z.string().optional(),
  deadline: z.string().min(4),
  status: z.enum(["Open", "Paused", "Closed", "Draft"]).default("Open"),
  skills: z.array(z.string()).default([]),
  description: z.string().min(1),
});

const statusSchema = z.object({
  status: z.enum(["Open", "Paused", "Closed", "Draft"]),
});

export const publicJobsRouter = Router();
publicJobsRouter.get("/", optionalJWT, listPublicJobsController);
publicJobsRouter.get("/:id", optionalJWT, getPublicJobController);

export const institutionJobsRouter = Router();
institutionJobsRouter.use(verifyJWT, requireRole("institution"));
institutionJobsRouter.get("/", listInstitutionJobsController);
institutionJobsRouter.get("/metrics", getInstitutionMetricsController);
institutionJobsRouter.post(
  "/",
  validateBody(jobSchema),
  createInstitutionJobController
);
institutionJobsRouter.put(
  "/:id",
  validateBody(jobSchema),
  updateInstitutionJobController
);
institutionJobsRouter.patch(
  "/:id/status",
  validateBody(statusSchema),
  updateInstitutionJobStatusController
);
institutionJobsRouter.post("/:id/duplicate", duplicateInstitutionJobController);
institutionJobsRouter.delete("/:id", deleteInstitutionJobController);
