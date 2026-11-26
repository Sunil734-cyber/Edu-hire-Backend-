import { NextFunction, Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import {
  applyToJob,
  listJobApplicantsForInstitution,
  listTeacherApplications,
  updateApplicationStatus,
} from "./application.service";

function parseId(raw: string | string[], label: string): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(`Invalid ${label} ID`, 400);
  }
  return id;
}

export async function applyToJobController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const jobId = parseId(req.params.id, "job");
    const data = await applyToJob(req.user!.id, jobId);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listMyApplicationsController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await listTeacherApplications(req.user!.id);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listJobApplicantsController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const jobId = parseId(req.params.id, "job");
    const data = await listJobApplicantsForInstitution(req.user!.id, jobId);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateApplicationStatusController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const applicationId = parseId(req.params.id, "application");
    const data = await updateApplicationStatus(
      req.user!.id,
      applicationId,
      req.body.status
    );
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
