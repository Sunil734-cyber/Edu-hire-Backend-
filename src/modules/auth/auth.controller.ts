import { NextFunction, Request, Response } from "express";
import {
  createFirebaseSession,
  getCurrentUser,
  loginUser,
  registerUser,
} from "./auth.service";

export async function sessionController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await createFirebaseSession(req.body);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function registerController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await registerUser(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function loginController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await loginUser(req.body);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function meController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await getCurrentUser(req.user!.id);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
