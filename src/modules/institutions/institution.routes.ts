import { Router } from "express";
import { z } from "zod";
import { verifyJWT } from "../../middleware/auth";
import { requireRole } from "../../middleware/requireRole";
import { validateBody } from "../../middleware/validate";
import {
  optionalEstablishedYear,
  optionalPostalCode,
  optionalProfileText,
  optionalProfileTextOnly,
  optionalProfileUrl,
  profileEmailSchema,
  profilePhoneSchema,
  requiredProfileTextOnly,
} from "../../utils/profileValidation";
import {
  getMyInstitutionController,
  upsertMyInstitutionController,
} from "./institution.controller";

const institutionSchema = z.object({
  institutionName: requiredProfileTextOnly(150),
  institutionType: z
    .enum([
      "University",
      "College",
      "K-12 School",
      "Research Institute",
      "Vocational / Training Center",
      "EdTech Organization",
      "Other",
    ])
    .default("University"),
  registrationId: optionalProfileText(100),
  yearEstablished: optionalEstablishedYear,
  institutionSize: z
    .enum(["", "1-50 employees", "51-200 employees", "201-1000", "1001-5000", "5000+"])
    .default(""),
  officialEmail: profileEmailSchema,
  phoneNumber: profilePhoneSchema,
  website: optionalProfileUrl,
  linkedinUrl: optionalProfileUrl,
  contactPersonName: optionalProfileTextOnly(100),
  contactPersonRole: optionalProfileTextOnly(100),
  address: optionalProfileText(250),
  city: requiredProfileTextOnly(100),
  state: optionalProfileTextOnly(100),
  postalCode: optionalPostalCode,
  country: requiredProfileTextOnly(100),
  about: optionalProfileText(2000),
  departments: z.array(requiredProfileTextOnly(100)).default([]),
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
