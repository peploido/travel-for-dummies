import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface PlaceItem {
  name: string;
  country: string;
  countryCode: string;
  lat: number;
  lon: number;
}

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  if (q.length < 2) {
    return NextResponse.json({ places: [] });
  }

  // 1. Primary: Open-Meteo Geocoding API (very fast, no API key, no strict rate limits)
  try {
    const omRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`,
      { cache: "no-store" }
    );
    if (omRes.ok) {
      const data = await omRes.json();
      const places: PlaceItem[] = (data.results || [])
        .map((r: { name?: string; country?: string; country_code?: string; latitude?: number; longitude?: number }) => ({
          name: r.name || q,
          country: r.country || "",
          countryCode: (r.country_code || "").toUpperCase(),
          lat: r.latitude ?? 0,
          lon: r.longitude ?? 0,
        }))
        .filter((p: PlaceItem) => Boolean(p.name && p.country));

      if (places.length > 0) {
        return NextResponse.json({ places, source: "open-meteo" });
      }
    }
  } catch {
    // fall through to Photon
  }

  // 2. Fallback: Photon (OpenStreetMap)
  try {
    const photonRes = await fetch(
      `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=6`,
      {
        headers: { "User-Agent": "TravelForDummiesApp/2.0" },
        cache: "no-store",
      }
    );
    if (photonRes.ok) {
      const data = await photonRes.json();
      const places: PlaceItem[] = (data.features || [])
        .map((f: {
          properties?: { name?: string; city?: string; country?: string; countrycode?: string };
          geometry?: { coordinates?: [number, number] };
        }) => {
          const p = f.properties || {};
          const coords = f.geometry?.coordinates || [0, 0];
          return {
            name: p.name || p.city || q,
            country: p.country || "",
            countryCode: (p.countrycode || "").toUpperCase(),
            lon: coords[0],
            lat: coords[1],
          };
        })
        .filter((p: PlaceItem) => Boolean(p.name && p.country));

      if (places.length > 0) {
        return NextResponse.json({ places, source: "photon" });
      }
    }
  } catch {
    // fall through
  }

  return NextResponse.json({ places: [], source: "none" });
}
