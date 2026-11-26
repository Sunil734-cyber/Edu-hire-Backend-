import { Router } from "express";
import { z } from "zod";
import { verifyJWT } from "../../middleware/auth";
import { requireRole } from "../../middleware/requireRole";
import { validateBody } from "../../middleware/validate";
import {
  getMyTeacherController,
  listTeachersController,
  upsertMyTeacherController,
} from "./teacher.controller";

const teacherSchema = z.object({
  fullName: z.string().min(1),
  designation: z.string().optional(),
  email: z.string().email(),
  phoneNumber: z.string().min(1),
  highestQualification: z.string().optional(),
  yearsOfExperience: z.string().optional(),
  primarySubject: z.string().min(1),
  subjects: z.array(z.string()).default([]),
  preferredEmploymentType: z
    .enum([
      "Full-time",
      "Part-time",
      "Contract",
      "Visiting / Adjunct",
      "Internship",
    ])
    .default("Full-time"),
  preferredWorkMode: z.enum(["On-site", "Hybrid", "Remote"]).default("On-site"),
  city: z.string().min(1),
  state: z.string().optional(),
  country: z.string().min(1),
  availability: z.string().optional(),
  portfolioUrl: z.string().optional(),
  linkedinUrl: z.string().optional(),
  bio: z.string().optional(),
  verifiedConfirmed: z.boolean().default(false),
});

export const teacherRouter = Router();

teacherRouter.get("/", listTeachersController);
teacherRouter.get(
  "/me",
  verifyJWT,
  requireRole("teacher"),
  getMyTeacherController
);
teacherRouter.put(
  "/me",
  verifyJWT,
  requireRole("teacher"),
  validateBody(teacherSchema),
  upsertMyTeacherController
);
