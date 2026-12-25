import { z } from "zod";
import { ALLOWED_INTERESTS } from "../models/User.js";
import { REPORT_REASONS } from "../models/Report.js";

export const guestAuthSchema = z.object({
  displayName: z.string().trim().min(2).max(32).optional(),
  interests: z
    .array(z.enum(ALLOWED_INTERESTS))
    .max(5)
    .optional()
    .default([]),
});

export const registerSchema = z.object({
  displayName: z.string().trim().min(2).max(32),
  email: z.string().trim().email().max(120),
  password: z.string().min(8).max(72),
  interests: z
    .array(z.enum(ALLOWED_INTERESTS))
    .max(5)
    .optional()
    .default([]),
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(72),
});

export const updateInterestsSchema = z.object({
  interests: z.array(z.enum(ALLOWED_INTERESTS)).max(5),
});

export const createReportSchema = z.object({
  roomId: z.string().trim().min(1).max(120),
  reportedUserId: z.string().trim().min(1).max(120),
  reason: z.enum(REPORT_REASONS),
  details: z.string().trim().max(500).optional().default(""),
});

export const chatMessageSchema = z.object({
  roomId: z.string().trim().min(1).max(120),
  text: z.string().trim().min(1).max(400),
});

export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        error: "Validation failed",
        details: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }
    req.validated = result.data;
    next();
  };
}
