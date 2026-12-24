/**
 * Google always returns to the AUTH_URL host, but the sign-in cookies live on
 * whichever host the visitor started from. On any other alias of the
 * deployment the callback therefore can't find them and sign-in fails.
 * Returns the canonical URL to send the visitor to, or null if already there.
 */
export function canonicalRedirect(opts: {
  host: string | null;
  path: string;
  authUrl: string | undefined;
  isProduction: boolean;
}): string | null {
  const { host, path, authUrl, isProduction } = opts;
  if (!isProduction || !authUrl || !host) return null;
  try {
    const canonical = new URL(authUrl);
    if (canonical.host === host.toLowerCase()) return null;
    return canonical.origin + path;
  } catch {
    return null;
  }
}

/** Plain-language message for an Auth.js error code. */
export function signInErrorMessage(code: string | undefined): string | null {
  if (!code) return null;
  switch (code) {
    case "AccessDenied":
      return "Google sign-in was cancelled or this account isn't allowed. Please try again.";
    case "OAuthAccountNotLinked":
      return "This email is already used with a different sign-in method.";
    default:
      return "That sign-in attempt expired or was interrupted. Please try again.";
  }
}
