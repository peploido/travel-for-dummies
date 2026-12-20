import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function stripCodeFences(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

interface PackingRequest {
  city: string;
  country: string;
  tripDays: number;
  luggage: "carry-on" | "checked";
  weatherSummary: string;
  plugSummary: string;
  documentsSummary: string;
  vaccinesSummary: string;
  apiKey?: string;
}

function buildContextAwareFallback(req: PackingRequest) {
  const packingItems = [
    {
      item: `${req.tripDays} days of breathable outfits (${req.luggage === "carry-on" ? "packing cubes" : "full wardrobe"})`,
      reason: `Tailored for ${req.tripDays} days with ${req.luggage} space.`,
    },
    {
      item: req.weatherSummary.toLowerCase().includes("rain") || req.weatherSummary.toLowerCase().includes("shower")
        ? "Compact umbrella & light rain jacket"
        : "Sunglasses & comfortable walking shoes",
      reason: `Based on live forecast: ${req.weatherSummary}.`,
    },
    {
      item: req.plugSummary.toLowerCase().includes("adapter required")
        ? `Power adapter (${req.plugSummary})`
        : "Standard Polish Type C/E charger + power bank",
      reason: req.plugSummary,
    },
    {
      item: "Multi-currency card (Revolut/Wise) + backup card",
      reason: "Avoids poor airport exchange rates on arrival.",
    },
    {
      item: req.luggage === "carry-on" ? "100ml clear liquids bag" : "Toiletry bag + basic first-aid kit",
      reason: req.luggage === "carry-on" ? "Mandatory for airport security screening." : "Extra room in checked luggage.",
    },
  ];

  const preFlightTasks = [
    {
      task: `Prepare entry documents: ${req.documentsSummary}`,
      timing: "At least 72 hours before flight",
    },
    {
      task: `Health & vaccines check: ${req.vaccinesSummary}`,
      timing: "2-4 weeks before departure",
    },
    {
      task: `Download offline Google Maps for ${req.city} & set up eSIM`,
      timing: "1 day before takeoff",
    },
    {
      task: "Check travel insurance & register trip in Odyseusz (gov.pl)",
      timing: "Before departure",
    },
  ];

  return { packingItems, preFlightTasks };
}

export async function POST(req: NextRequest) {
  let body: PackingRequest;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const serverKey = (process.env.GEMINI_API_KEY || "").trim();
  const effectiveKey =
    (body.apiKey || "").trim() ||
    (serverKey && serverKey !== "your_gemini_api_key_here" ? serverKey : "");

  if (!effectiveKey) {
    return NextResponse.json({
      ...buildContextAwareFallback(body),
      source: "fallback",
    });
  }

  const systemPrompt = `You are the "Smart Packing & Pre-Flight Agent" inside Travel for Dummies.
Synthesize the live dashboard facts (10-day weather, power plug compatibility from Poland, documents, vaccines) into a hyper-specific, practical checklist for a Polish/EU traveler.
Rules:
- Return 6 packingItems and 4 preFlightTasks.
- Explicitly reference the real weather temperatures/rain, exact plug type, and exact document requirements in the "reason" or "timing" fields.
- Keep items short and actionable.`;

  const userPrompt = `Destination: ${body.city}, ${body.country}
Trip length: ${body.tripDays} days
Luggage: ${body.luggage}
Live 10-day weather summary: ${body.weatherSummary}
Power plugs (from Poland): ${body.plugSummary}
Entry documents (Polish EU citizen): ${body.documentsSummary}
Vaccines: ${body.vaccinesSummary}`;

  const responseSchema = {
    type: "OBJECT",
    properties: {
      packingItems: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            item: { type: "STRING" },
            reason: { type: "STRING" },
          },
          required: ["item", "reason"],
        },
      },
      preFlightTasks: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            task: { type: "STRING" },
            timing: { type: "STRING" },
          },
          required: ["task", "timing"],
        },
      },
    },
    required: ["packingItems", "preFlightTasks"],
  };

  const models = ["gemini-3.8-flash", "gemini-2.5-flash"];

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
              temperature: 0.5,
            },
          }),
        }
      );

      if (!response.ok) continue;
      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) continue;

      const parsed = JSON.parse(stripCodeFences(rawText));
      if (Array.isArray(parsed.packingItems) && Array.isArray(parsed.preFlightTasks)) {
        return NextResponse.json({
          packingItems: parsed.packingItems,
          preFlightTasks: parsed.preFlightTasks,
          source: "gemini",
          model,
        });
      }
    } catch {
      // try next model
    }
  }

  return NextResponse.json({
    ...buildContextAwareFallback(body),
    source: "fallback",
  });
}
