import { Router } from "express";
import { z } from "zod";
import { verifyJWT } from "../../middleware/auth";
import { requireRole } from "../../middleware/requireRole";
import { validateBody } from "../../middleware/validate";
import {
  optionalExperience,
  optionalProfileText,
  optionalProfileTextOnly,
  optionalProfileUrl,
  profileEmailSchema,
  profilePhoneSchema,
  requiredProfileTextOnly,
} from "../../utils/profileValidation";
import {
  getMyTeacherController,
  listTeachersController,
  upsertMyTeacherController,
} from "./teacher.controller";

const teacherSchema = z.object({
  fullName: requiredProfileTextOnly(100),
  designation: optionalProfileTextOnly(100),
  email: profileEmailSchema,
  phoneNumber: profilePhoneSchema,
  highestQualification: optionalProfileTextOnly(150),
  yearsOfExperience: optionalExperience,
  primarySubject: requiredProfileTextOnly(100),
  subjects: z.array(requiredProfileTextOnly(80)).default([]),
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
  city: requiredProfileTextOnly(100),
  state: optionalProfileTextOnly(100),
  country: requiredProfileTextOnly(100),
  availability: optionalProfileText(100),
  portfolioUrl: optionalProfileUrl,
  linkedinUrl: optionalProfileUrl,
  bio: optionalProfileText(2000),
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
