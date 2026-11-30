import { Router } from "express";
import { z } from "zod";
import { verifyJWT } from "../../middleware/auth";
import { validateBody } from "../../middleware/validate";
import { profileEmailSchema } from "../../utils/profileValidation";
import {
  loginController,
  meController,
  registerController,
  sessionController,
} from "./auth.controller";

const registerSchema = z.object({
  email: profileEmailSchema,
  password: z.string().min(6),
  role: z.enum(["institution", "teacher"]),
});

const loginSchema = z.object({
  email: profileEmailSchema,
  password: z.string().min(1),
});

const sessionSchema = z.object({
  idToken: z.string().min(10),
  role: z.enum(["institution", "teacher"]).optional(),
});

export const authRouter = Router();

authRouter.post("/register", validateBody(registerSchema), registerController);
authRouter.post("/login", validateBody(loginSchema), loginController);
authRouter.post("/session", validateBody(sessionSchema), sessionController);
authRouter.get("/me", verifyJWT, meController);
