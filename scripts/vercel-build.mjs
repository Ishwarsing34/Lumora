// Vercel runs this (see vercel.json). Production deploys apply pending
// migrations first; if one fails, the build fails and the old version stays live.
import { execSync } from "node:child_process";

const run = (cmd, env = {}) =>
  execSync(cmd, { stdio: "inherit", env: { ...process.env, ...env } });

if (process.env.VERCEL_ENV === "production") {
  // Prisma locks the database while migrating, which needs a direct
  // connection. Neon's is the pooled host name without "-pooler".
  const url = (process.env.DATABASE_URL ?? "").replace("-pooler.", ".");
  run("prisma migrate deploy", { DATABASE_URL: url });
}
run("next build");
