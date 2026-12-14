import { z } from "zod";

export const userRoleSchema = z.enum(["admin", "viewer"]);
export type UserRole = z.infer<typeof userRoleSchema>;

export const transactionTypeSchema = z.enum(["credit", "debit"]);
export type TransactionType = z.infer<typeof transactionTypeSchema>;

export const transactionCategorySchema = z.enum([
  "salary",
  "withdrawal",
  "correction",
]);
export type TransactionCategory = z.infer<typeof transactionCategorySchema>;

export const MAX_TRANSACTION_AMOUNT_PKR = 100_000_000; // Rs 100,000,000 (10 Crore PKR)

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

export const transactionInputSchema = z.object({
  amount: z.coerce
    .number({ message: "Enter a valid amount in PKR" })
    .int("Amount must be a whole number in PKR")
    .positive("Amount must be greater than Rs 0")
    .max(
      MAX_TRANSACTION_AMOUNT_PKR,
      `Amount cannot exceed Rs ${MAX_TRANSACTION_AMOUNT_PKR.toLocaleString("en-PK")}`
    ),
  note: z
    .string()
    .trim()
    .max(200, "Note cannot exceed 200 characters")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
  pin: pinSchema,
});

export type TransactionInput = z.input<typeof transactionInputSchema>;

const isoDateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format");

export const transactionFilterSchema = z.object({
  type: z.enum(["all", "credit", "debit"]).default("all"),
  from: isoDateString.optional().or(z.literal("")),
  to: isoDateString.optional().or(z.literal("")),
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(15),
});

export type TransactionFilterInput = z.infer<typeof transactionFilterSchema>;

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
