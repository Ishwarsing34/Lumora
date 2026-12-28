// Vercel runs this instead of `build`. Production deploys apply pending
// migrations first; if one fails, the build fails and the old version stays live.
import { execSync } from "node:child_process";

const run = (cmd) => execSync(cmd, { stdio: "inherit" });
if (process.env.VERCEL_ENV === "production") run("prisma migrate deploy");
run("next build");
