import { z } from "zod";

const PROFILE_TEXT_PATTERN = /^[\p{L}\p{M}\s.,'’&()+\/#-]+$/u;

export const requiredProfileTextOnly = (maxLength: number) =>
  z
    .string()
    .trim()
    .min(1, "is required")
    .max(maxLength)
    .regex(PROFILE_TEXT_PATTERN, "must contain text only");

export const optionalProfileTextOnly = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .refine(
      (value) => !value || PROFILE_TEXT_PATTERN.test(value),
      "must contain text only"
    )
    .optional();

export const profilePhoneSchema = z
  .string()
  .trim()
  .regex(/^9\d{9}$/, "must be exactly 10 digits and start with 9");

export const optionalProfileText = (maxLength: number) =>
  z.string().trim().max(maxLength).optional();

export const optionalProfileUrl = z
  .string()
  .trim()
  .max(2048)
  .refine((value) => {
    if (!value) return true;
    try {
      const url = new URL(value);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  }, "must be a valid http:// or https:// URL")
  .optional();

export const profileEmailSchema = z
  .string()
  .trim()
  .max(254)
  .email("must be a valid email address")
  .refine((value) => value === value.toLowerCase(), "must use lowercase letters");

export const optionalExperience = z
  .string()
  .trim()
  .max(30)
  .refine((value) => {
    if (!value) return true;
    if (!/^(?:\d+(?:\.\d+)?)\s*(?:years?|yrs?)?$/i.test(value)) return false;
    return Number.parseFloat(value) <= 60;
  }, "must be a number of years no greater than 60")
  .optional();

export const optionalEstablishedYear = z
  .string()
  .trim()
  .refine((value) => {
    if (!value) return true;
    const year = Number(value);
    return (
      /^\d{4}$/.test(value) &&
      year >= 1800 &&
      year <= new Date().getFullYear()
    );
  }, "must be a year between 1800 and the current year")
  .optional();

export const optionalPostalCode = z
  .string()
  .trim()
  .refine(
    (value) =>
      !value || /^[a-zA-Z0-9][a-zA-Z0-9 -]{0,10}[a-zA-Z0-9]$/.test(value),
    "must be a 2-12 character postal code"
  )
  .optional();
