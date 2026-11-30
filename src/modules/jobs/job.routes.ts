import { Router } from "express";
import { z } from "zod";
import { optionalJWT, verifyJWT } from "../../middleware/auth";
import { requireRole } from "../../middleware/requireRole";
import { validateBody } from "../../middleware/validate";
import {
  isValidCalendarDate,
  optionalJobTextOrNumber,
  requiredJobText,
} from "./jobValidation";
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
  title: requiredJobText(255),
  department: requiredJobText(150),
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
  location: requiredJobText(150),
  salaryRange: optionalJobTextOrNumber(120),
  experienceLevel: optionalJobTextOrNumber(80),
  deadline: z.string().refine(isValidCalendarDate, "must be a valid date"),
  status: z.enum(["Open", "Paused", "Closed", "Draft"]).default("Open"),
  skills: z.array(requiredJobText(100)).default([]),
  description: requiredJobText(10000),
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
