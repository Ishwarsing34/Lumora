"use client";

// Last-resort boundary: replaces the root layout, so it can't rely on
// providers, fonts or Tailwind being loaded — inline styles only.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#f8f9f9",
          color: "#17181c",
          fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif",
          textAlign: "center",
          padding: 24,
        }}
      >
        <div style={{ maxWidth: 440 }}>
          <p
            style={{
              fontSize: 72,
              fontWeight: 700,
              letterSpacing: "-0.04em",
              margin: 0,
            }}
          >
            500
          </p>
          <h1 style={{ fontSize: 24, margin: "8px 0" }}>
            Lumora hit a critical error
          </h1>
          <p style={{ opacity: 0.7 }}>
            Please reload the page. If this keeps happening, check the server
            logs.
          </p>
          {error.digest && (
            <p style={{ opacity: 0.5, fontFamily: "monospace", fontSize: 12 }}>
              Reference: {error.digest}
            </p>
          )}
          <button
            onClick={reset}
            style={{
              marginTop: 16,
              padding: "10px 20px",
              borderRadius: 10,
              border: "1.5px solid #17181c",
              background: "#ffcb29",
              color: "#17181c",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Reload
          </button>
        </div>
      </body>
    </html>
  );
}
