import { z } from "zod";

export const userRoleSchema = z.enum(["admin", "viewer"]);
export type UserRole = z.infer<typeof userRoleSchema>;

export const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, "Username is required")
    .max(64, "Username is too long")
    .transform((val) => val.toLowerCase()),
  password: z
    .string()
    .min(1, "Password is required")
    .max(128, "Password is too long"),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const pinSchema = z
  .string()
  .trim()
  .regex(/^\d{4,6}$/, "PIN must be 4 to 6 digits");

export const seedEnvSchema = z.object({
  ADMIN_NAME: z.string().trim().min(1, "ADMIN_NAME is required"),
  ADMIN_USERNAME: z
    .string()
    .trim()
    .min(1, "ADMIN_USERNAME is required")
    .transform((val) => val.toLowerCase()),
  ADMIN_PASSWORD: z
    .string()
    .min(8, "ADMIN_PASSWORD must be at least 8 characters"),
  ADMIN_PIN: pinSchema,
  VIEWER_NAME: z.string().trim().min(1, "VIEWER_NAME is required"),
  VIEWER_USERNAME: z
    .string()
    .trim()
    .min(1, "VIEWER_USERNAME is required")
    .transform((val) => val.toLowerCase()),
  VIEWER_PASSWORD: z
    .string()
    .min(8, "VIEWER_PASSWORD must be at least 8 characters"),
});
