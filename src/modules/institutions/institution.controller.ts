import { NextFunction, Request, Response } from "express";
import {
  getInstitutionByUserId,
  upsertInstitution,
} from "./institution.service";

export async function getMyInstitutionController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await getInstitutionByUserId(req.user!.id);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function upsertMyInstitutionController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await upsertInstitution(req.user!.id, req.body);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
