import { getWorldShapes } from "@/lib/geo/world-paths";

// Country outlines never change: render once at build time and let browsers
// cache them, instead of inlining ~150 KB into every dashboard response.
export const dynamic = "force-static";

export function GET() {
  return Response.json(getWorldShapes(), {
    headers: {
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
    },
  });
}
