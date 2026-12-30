import { z } from "zod";

export const preOnboardingSchema = z
  .object({
    first_name: z.string().trim().min(1, "Enter your first name").max(100),
    last_name: z.string().trim().min(1, "Enter your last name").max(100),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Include an uppercase letter")
      .regex(/[a-z]/, "Include a lowercase letter")
      .regex(/[0-9]/, "Include a number"),
    confirmPassword: z.string(),
    date_of_birth: z
      .string()
      .refine(
        (value) => value === "" || /^\d{4}-\d{2}-\d{2}$/.test(value),
        "Enter a date as YYYY-MM-DD",
      ),
    social_security_number: z
      .string()
      .trim()
      .regex(/^\d{3}-?\d{2}-?\d{4}$/, "Enter a 9-digit Social Security number"),
    filing_status: z
      .string()
      .min(1, "Select a filing status"),
    client_code: z.string().max(100, "Client code is too long"),
    reason_for_consultation: z
      .string()
      .max(2000, "Please keep this under 2000 characters"),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type PreOnboardingFormData = z.infer<typeof preOnboardingSchema>;
