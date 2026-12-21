import { z } from "zod";

const schema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    DATABASE_URL: z.string().url(),
    AUTH_SECRET: z.string().min(16).optional(),
    AUTH_GOOGLE_ID: z.string().optional().default(""),
    AUTH_GOOGLE_SECRET: z.string().optional().default(""),
    ENABLE_DEMO_LOGIN: z
      .string()
      .optional()
      .transform((v) => v === "true"),
    ADMIN_EMAILS: z
      .string()
      .optional()
      .transform((v) =>
        (v ?? "")
          .split(",")
          .map((e) => e.trim().toLowerCase())
          .filter(Boolean),
      ),
    NEXT_PUBLIC_APP_URL: z.string().url().optional(),
    NEXT_PHASE: z.string().optional(),
  })
  .superRefine((v, ctx) => {
    // A real secret is mandatory for a running production server, but not while
    // `next build` collects page data (e.g. inside a Docker build stage).
    const building = v.NEXT_PHASE === "phase-production-build";
    if (v.NODE_ENV === "production" && !building && !v.AUTH_SECRET) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["AUTH_SECRET"],
        message:
          "is required in production (generate one with: npx auth secret)",
      });
    }
  });

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((i) => `  • ${i.path.join(".")}: ${i.message}`)
    .join("\n");
  throw new Error(
    `❌ Invalid environment variables:\n${issues}\nSee .env.example for reference.`,
  );
}

export const env = {
  ...parsed.data,
  isProd: parsed.data.NODE_ENV === "production",
  googleEnabled: Boolean(
    parsed.data.AUTH_GOOGLE_ID && parsed.data.AUTH_GOOGLE_SECRET,
  ),
  /** Passwordless demo login is never available in production builds. */
  demoLoginEnabled:
    parsed.data.NODE_ENV !== "production" && parsed.data.ENABLE_DEMO_LOGIN,
};
