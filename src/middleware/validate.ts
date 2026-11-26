import { NextFunction, Request, Response } from "express";
import { ZodSchema } from "zod";
import { AppError } from "../utils/AppError";

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const message = result.error.errors
        .map((err) => `${err.path.join(".") || "body"}: ${err.message}`)
        .join("; ");
      return next(new AppError(message, 400));
    }
    req.body = result.data;
    return next();
  };
}
