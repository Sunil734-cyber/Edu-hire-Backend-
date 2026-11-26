import fs from "fs";
import path from "path";
import { NextFunction, Request, Response } from "express";

const logsDir = path.resolve(process.cwd(), "logs");
const logFilePath = path.join(logsDir, "api-requests.log");

fs.mkdirSync(logsDir, { recursive: true });

export function requestLogger(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const startTime = process.hrtime.bigint();

  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - startTime) / 1_000_000;
    const timestamp = new Date().toISOString();
    const userTag = req.user ? `${req.user.id}:${req.user.role}` : "anonymous";
    const ip = req.ip || req.socket.remoteAddress || "unknown";

    const logLine = `[${timestamp}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${durationMs.toFixed(2)}ms) ip=${ip} user=${userTag}\n`;

    fs.appendFile(logFilePath, logLine, (err) => {
      if (err) {
        console.error("Failed to write API request log:", err);
      }
    });
  });

  next();
}
