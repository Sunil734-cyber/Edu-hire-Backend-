import { z } from "zod";

const HAS_LETTER = /\p{L}/u;
const HAS_LETTER_OR_NUMBER = /[\p{L}\p{N}]/u;

export const requiredJobText = (maxLength: number) =>
  z
    .string()
    .trim()
    .min(1, "is required")
    .max(maxLength)
    .refine((value) => HAS_LETTER.test(value), "must contain letters");

export const optionalJobTextOrNumber = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .refine(
      (value) => !value || HAS_LETTER_OR_NUMBER.test(value),
      "must contain letters or numbers"
    )
    .optional();

export function isValidCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}
