import { NextFunction, Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import {
  createInstitutionJob,
  deleteInstitutionJob,
  duplicateInstitutionJob,
  getInstitutionMetrics,
  getPublicJobById,
  listInstitutionJobs,
  listPublicJobs,
  updateInstitutionJob,
  updateInstitutionJobStatus,
} from "./job.service";

function parseId(raw: string | string[]): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError("Invalid job ID", 400);
  }
  return id;
}

export async function listPublicJobsController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await listPublicJobs({
      q: typeof req.query.q === "string" ? req.query.q : undefined,
      subject:
        typeof req.query.subject === "string" ? req.query.subject : undefined,
      workMode:
        typeof req.query.workMode === "string" ? req.query.workMode : undefined,
      teacherUserId:
        req.user?.role === "teacher" ? req.user.id : undefined,
    });
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getPublicJobController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const jobId = parseId(req.params.id);
    const data = await getPublicJobById(
      jobId,
      req.user?.role === "teacher" ? req.user.id : undefined
    );
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listInstitutionJobsController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await listInstitutionJobs(req.user!.id, {
      status:
        typeof req.query.status === "string" ? req.query.status : undefined,
      department:
        typeof req.query.department === "string"
          ? req.query.department
          : undefined,
      q: typeof req.query.q === "string" ? req.query.q : undefined,
    });
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getInstitutionMetricsController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await getInstitutionMetrics(req.user!.id);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createInstitutionJobController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await createInstitutionJob(req.user!.id, req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateInstitutionJobController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const jobId = parseId(req.params.id);
    const data = await updateInstitutionJob(req.user!.id, jobId, req.body);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateInstitutionJobStatusController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const jobId = parseId(req.params.id);
    const data = await updateInstitutionJobStatus(
      req.user!.id,
      jobId,
      req.body.status
    );
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function duplicateInstitutionJobController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const jobId = parseId(req.params.id);
    const data = await duplicateInstitutionJob(req.user!.id, jobId);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function deleteInstitutionJobController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const jobId = parseId(req.params.id);
    await deleteInstitutionJob(req.user!.id, jobId);
    res.status(200).json({ success: true, message: "Job deleted" });
  } catch (err) {
    next(err);
  }
}
