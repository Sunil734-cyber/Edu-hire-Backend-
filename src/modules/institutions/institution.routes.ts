import { Router } from "express";
import { z } from "zod";
import { verifyJWT } from "../../middleware/auth";
import { requireRole } from "../../middleware/requireRole";
import { validateBody } from "../../middleware/validate";
import {
  getMyInstitutionController,
  upsertMyInstitutionController,
} from "./institution.controller";

const institutionSchema = z.object({
  institutionName: z.string().min(1),
  institutionType: z.string().default("University"),
  registrationId: z.string().optional(),
  yearEstablished: z.string().optional(),
  institutionSize: z.string().optional(),
  officialEmail: z.string().email(),
  phoneNumber: z.string().min(1),
  website: z.string().optional(),
  linkedinUrl: z.string().optional(),
  contactPersonName: z.string().optional(),
  contactPersonRole: z.string().optional(),
  address: z.string().optional(),
  city: z.string().min(1),
  state: z.string().optional(),
  postalCode: z.string().optional(),
  country: z.string().min(1),
  about: z.string().optional(),
  departments: z.array(z.string()).default([]),
  defaultWorkMode: z.enum(["On-site", "Hybrid", "Remote"]).default("On-site"),
  verifiedConfirmed: z.boolean().default(false),
});

export const institutionRouter = Router();

institutionRouter.use(verifyJWT, requireRole("institution"));
institutionRouter.get("/me", getMyInstitutionController);
institutionRouter.put(
  "/me",
  validateBody(institutionSchema),
  upsertMyInstitutionController
);
