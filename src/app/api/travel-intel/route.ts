import { NextRequest, NextResponse } from "next/server";
import { getFallbackIntel } from "@/data/fallbackIntel";

export const dynamic = "force-dynamic";

function stripCodeFences(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

export async function POST(req: NextRequest) {
  let city = "";
  let country = "";
  let clientApiKey = "";
  try {
    const body = await req.json();
    city = String(body.city || "").trim();
    country = String(body.country || "").trim();
    clientApiKey = String(body.apiKey || "").trim();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!city) {
    return NextResponse.json({ error: "City is required" }, { status: 400 });
  }

  const serverKey = (process.env.GEMINI_API_KEY || "").trim();
  const effectiveKey =
    clientApiKey ||
    (serverKey && serverKey !== "your_gemini_api_key_here" ? serverKey : "");

  if (!effectiveKey) {
    return NextResponse.json({
      intel: getFallbackIntel(city, country),
      source: "fallback",
      warning: "Demo Mode: add GEMINI_API_KEY in Vercel (or via API Key button) for live AI travel briefings.",
    });
  }

  const systemPrompt = `You are a practical, friendly travel briefing expert for "Travel for Dummies".
Generate an accurate, concise travel briefing in ENGLISH specifically from the perspective of a POLISH (EU) citizen traveling to the requested city/country.
Be concrete and specific. Avoid fluff.`;

  const userPrompt = `Destination: ${city}, ${country}.
Return JSON with:
- summaryBullets: array of exactly 3 short bullets (climate, vibe, who it's best for)
- documents: { badge (max 4 words e.g. "EU ID or Passport" or "Passport + ESTA"), details (1-2 crisp sentences for Polish EU citizens) }
- vaccines: { status (max 4 words), details (1-2 sentences on mandatory & recommended vaccines) }
- safety: { level (integer 1=Normal, 2=Increased caution, 3=Reconsider travel, 4=Do not travel), label, description (1-2 sentences) }
- firstTwoHours: { connectivity (eSIM/SIM tip), airportTransfer (best way to city center), paymentsAndTipping (card vs cash + tipping norm), scamAlert (1 common tourist trap to avoid) }`;

  const responseSchema = {
    type: "OBJECT",
    properties: {
      summaryBullets: { type: "ARRAY", items: { type: "STRING" } },
      documents: {
        type: "OBJECT",
        properties: {
          badge: { type: "STRING" },
          details: { type: "STRING" },
        },
        required: ["badge", "details"],
      },
      vaccines: {
        type: "OBJECT",
        properties: {
          status: { type: "STRING" },
          details: { type: "STRING" },
        },
        required: ["status", "details"],
      },
      safety: {
        type: "OBJECT",
        properties: {
          level: { type: "INTEGER" },
          label: { type: "STRING" },
          description: { type: "STRING" },
        },
        required: ["level", "label", "description"],
      },
      firstTwoHours: {
        type: "OBJECT",
        properties: {
          connectivity: { type: "STRING" },
          airportTransfer: { type: "STRING" },
          paymentsAndTipping: { type: "STRING" },
          scamAlert: { type: "STRING" },
        },
        required: ["connectivity", "airportTransfer", "paymentsAndTipping", "scamAlert"],
      },
    },
    required: ["summaryBullets", "documents", "vaccines", "safety", "firstTwoHours"],
  };

  const models = ["gemini-3.8-flash", "gemini-2.5-flash"];
  let lastError = "";

  for (const model of models) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(effectiveKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: "user", parts: [{ text: userPrompt }] }],
            generationConfig: {
              responseMimeType: "application/json",
              responseSchema,
              temperature: 0.4,
            },
          }),
        }
      );

      if (!response.ok) {
        const errText = await response.text().catch(() => "");
        lastError = `${model} HTTP ${response.status}: ${errText.slice(0, 140)}`;
        continue;
      }

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) continue;

      const parsed = JSON.parse(stripCodeFences(rawText));
      const levelNum = Math.min(4, Math.max(1, Number(parsed.safety?.level) || 1)) as 1 | 2 | 3 | 4;
      parsed.safety.level = levelNum;

      return NextResponse.json({
        intel: parsed,
        source: "gemini",
        model,
      });
    } catch (e) {
      lastError = e instanceof Error ? e.message : String(e);
    }
  }

  return NextResponse.json({
    intel: getFallbackIntel(city, country),
    source: "fallback",
    warning: `Gemini API fallback (${lastError || "unavailable"}). Showing built-in briefing.`,
  });
}
