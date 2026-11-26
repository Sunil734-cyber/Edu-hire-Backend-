import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(4000),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),
  DB_HOST: z.string().default("localhost"),
  DB_PORT: z.coerce.number().default(3306),
  DB_USER: z.string().default("root"),
  DB_PASSWORD: z.string().default(""),
  DB_NAME: z.string().default("eduhire_portal"),
  /** Enable TLS when connecting to a hosted MySQL (Aiven, TiDB, PlanetScale...). */
  DB_SSL: z
    .string()
    .default("false")
    .transform((value) => value.toLowerCase() === "true"),
  JWT_SECRET: z
    .string()
    .min(8)
    .default("eduhire_dev_secret_change_in_production"),
  JWT_EXPIRES_IN: z.string().default("7d"),
  FIREBASE_PROJECT_ID: z.string().default("internship-assessment-eed65"),
});

export const env = envSchema.parse(process.env);
