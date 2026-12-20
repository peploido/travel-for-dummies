import { NextRequest, NextResponse } from "next/server";
import { COUNTRY_META } from "@/data/countryFallback";

export const dynamic = "force-dynamic";

async function fetchNbpRate(code: string): Promise<number | null> {
  if (!code) return null;
  if (code === "PLN") return 1;
  for (const table of ["a", "b"]) {
    try {
      const res = await fetch(
        `https://api.nbp.pl/api/exchangerates/rates/${table}/${code.toLowerCase()}/?format=json`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = await res.json();
        const mid = data?.rates?.[0]?.mid;
        if (typeof mid === "number") return mid;
      }
    } catch {
      // try next table
    }
  }
  return null;
}

export async function GET(req: NextRequest) {
  const code = (req.nextUrl.searchParams.get("code") || "").trim().toUpperCase();
  if (!code) {
    return NextResponse.json({ error: "Country code required" }, { status: 400 });
  }

  let drivingSide: string | null = COUNTRY_META[code]?.drivingSide || null;
  let currencyCode: string | null = COUNTRY_META[code]?.currencyCode || null;
  let currencyName: string | null = COUNTRY_META[code]?.currencyName || null;
  let currencySymbol: string | null = COUNTRY_META[code]?.currencySymbol || null;

  // Query REST Countries if we don't have local metadata yet
  if (!currencyCode || !drivingSide) {
    try {
      const res = await fetch(
        `https://restcountries.com/v3.1/alpha/${encodeURIComponent(code)}?fields=car,currencies`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const info = await res.json();
        if (!drivingSide && info?.car?.side) {
          drivingSide = info.car.side === "left" ? "Left-hand traffic" : "Right-hand traffic";
        }
        if (!currencyCode && info?.currencies) {
          const first = Object.keys(info.currencies)[0];
          if (first) {
            currencyCode = first;
            currencyName = info.currencies[first]?.name || first;
            currencySymbol = info.currencies[first]?.symbol || first;
          }
        }
      }
    } catch {
      // keep local fallback
    }
  }

  const rateToPln = currencyCode ? await fetchNbpRate(currencyCode) : null;

  return NextResponse.json({
    code,
    drivingSide,
    currency: currencyCode
      ? {
          code: currencyCode,
          name: currencyName || currencyCode,
          symbol: currencySymbol || currencyCode,
          rateToPln,
        }
      : null,
  });
}
