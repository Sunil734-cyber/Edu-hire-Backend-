import { Router } from "express";
import { z } from "zod";
import { verifyJWT } from "../../middleware/auth";
import { requireRole } from "../../middleware/requireRole";
import { validateBody } from "../../middleware/validate";
import {
  applyToJobController,
  listJobApplicantsController,
  listMyApplicationsController,
  updateApplicationStatusController,
} from "./application.controller";

const applicationStatusSchema = z.object({
  status: z.enum([
    "Submitted",
    "Under Review",
    "Shortlisted",
    "Interviewing",
    "Rejected",
    "Accepted",
  ]),
});

export const teacherApplicationsRouter = Router();
teacherApplicationsRouter.use(verifyJWT, requireRole("teacher"));
teacherApplicationsRouter.get("/", listMyApplicationsController);

export const jobApplyRouter = Router();
jobApplyRouter.post(
  "/:id/apply",
  verifyJWT,
  requireRole("teacher"),
  applyToJobController
);

export const institutionApplicationsRouter = Router();
institutionApplicationsRouter.use(verifyJWT, requireRole("institution"));
institutionApplicationsRouter.get(
  "/jobs/:id/applicants",
  listJobApplicantsController
);
institutionApplicationsRouter.patch(
  "/applications/:id/status",
  validateBody(applicationStatusSchema),
  updateApplicationStatusController
);
