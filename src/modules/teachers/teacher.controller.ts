import { NextFunction, Request, Response } from "express";
import {
  getTeacherByUserId,
  listTeachers,
  upsertTeacher,
} from "./teacher.service";

export async function listTeachersController(
  _req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await listTeachers();
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getMyTeacherController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await getTeacherByUserId(req.user!.id);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function upsertMyTeacherController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await upsertTeacher(req.user!.id, req.body);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
