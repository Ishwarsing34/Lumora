import "server-only";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import countries from "i18n-iso-countries";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import world from "world-atlas/countries-110m.json";

export type CountryShape = { code: string; name: string; d: string };

export const MAP_WIDTH = 960;
export const MAP_HEIGHT = 470;

let cache: CountryShape[] | null = null;

/** SVG path for every country (computed once per server process). */
export function getWorldShapes(): CountryShape[] {
  if (cache) return cache;
  const topo = world as unknown as Topology<{
    countries: GeometryCollection<{ name: string }>;
  }>;
  const fc = feature(topo, topo.objects.countries);
  const projection = geoNaturalEarth1().fitExtent(
    [
      [4, 4],
      [MAP_WIDTH - 4, MAP_HEIGHT - 4],
    ],
    fc,
  );
  // 1 decimal is sub-pixel at this size and roughly halves the payload
  const path = geoPath(projection).digits(1);
  cache = fc.features
    .filter((f) => f.properties?.name !== "Antarctica")
    .map((f) => {
      const numeric = String(f.id ?? "").padStart(3, "0");
      return {
        code: countries.numericToAlpha2(numeric) ?? "",
        name: f.properties?.name ?? "",
        d: path(f) ?? "",
      };
    })
    .filter((s) => s.d);
  return cache;
}
