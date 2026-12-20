import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface PhotoItem {
  url: string;
  alt: string;
  credit: string;
}

export async function GET(req: NextRequest) {
  const query = (req.nextUrl.searchParams.get("q") || "").trim();
  if (!query) {
    return NextResponse.json({ photos: [], source: "none" });
  }

  const unsplashKey = (process.env.UNSPLASH_ACCESS_KEY || "").trim();

  // 1. Try Unsplash API if key is configured
  if (unsplashKey && unsplashKey !== "your_unsplash_access_key_here") {
    try {
      const res = await fetch(
        `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query + " travel cityscape")}&per_page=3&orientation=landscape`,
        {
          headers: { Authorization: `Client-ID ${unsplashKey}` },
          cache: "no-store",
        }
      );
      if (res.ok) {
        const data = await res.json();
        const photos: PhotoItem[] = (data.results || []).slice(0, 3).map((p: { urls?: { regular?: string }; alt_description?: string; user?: { name?: string } }) => ({
          url: p.urls?.regular || "",
          alt: p.alt_description || query,
          credit: p.user?.name ? `Photo by ${p.user.name} on Unsplash` : "Unsplash",
        })).filter((p: PhotoItem) => Boolean(p.url));

        if (photos.length > 0) {
          return NextResponse.json({ photos, source: "unsplash" });
        }
      }
    } catch {
      // fall through to Wikimedia
    }
  }

  // 2. Free zero-config fallback: Wikimedia Commons API
  try {
    const wikiRes = await fetch(
      `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(query + " skyline OR city OR landmark")}&gsrlimit=8&prop=imageinfo&iiprop=url|mime|dimensions&iiurlwidth=900&format=json&origin=*`,
      { cache: "no-store" }
    );
    if (wikiRes.ok) {
      const data = await wikiRes.json();
      const pages = Object.values(data?.query?.pages || {}) as Array<{
        title?: string;
        imageinfo?: Array<{ thumburl?: string; url?: string; mime?: string; width?: number; height?: number }>;
      }>;
      const photos: PhotoItem[] = [];
      for (const page of pages) {
        const info = page.imageinfo?.[0];
        if (!info) continue;
        if (info.mime !== "image/jpeg" && info.mime !== "image/png") continue;
        if (info.width && info.height && info.width < info.height) continue;
        const url = info.thumburl || info.url;
        if (url) {
          photos.push({
            url,
            alt: page.title?.replace(/^File:/, "").replace(/\.[^.]+$/, "") || query,
            credit: "Wikimedia Commons",
          });
        }
        if (photos.length === 3) break;
      }
      if (photos.length > 0) {
        return NextResponse.json({ photos, source: "wikimedia" });
      }
    }
  } catch {
    // fall through
  }

  return NextResponse.json({ photos: [], source: "fallback" });
}
