import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export async function POST(req: NextRequest) {
  let city = "";
  let country = "";
  let message = "";
  let history: ChatMessage[] = [];
  let context = "";
  let clientApiKey = "";

  try {
    const body = await req.json();
    city = String(body.city || "");
    country = String(body.country || "");
    message = String(body.message || "").trim();
    history = Array.isArray(body.history) ? body.history.slice(-6) : [];
    context = String(body.context || "");
    clientApiKey = String(body.apiKey || "").trim();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!message) {
    return NextResponse.json({ error: "Message is required" }, { status: 400 });
  }

  const serverKey = (process.env.GEMINI_API_KEY || "").trim();
  const effectiveKey =
    clientApiKey ||
    (serverKey && serverKey !== "your_gemini_api_key_here" ? serverKey : "");

  if (!effectiveKey) {
    return NextResponse.json({
      reply: `I'm grounded in your live ${city} dashboard (${context.slice(0, 140)}...). Add GEMINI_API_KEY in Vercel Environment Variables (and Redeploy) or click the API Key button above to ask custom budget, weather, and local etiquette questions!`,
      source: "fallback",
    });
  }

  const systemPrompt = `You are the "Dummy-Proof Travel Concierge" inside Travel for Dummies.
The user is a Polish (EU) traveler planning a trip to ${city}, ${country}.
LIVE DASHBOARD CONTEXT (use these exact live numbers and facts when answering):
${context}

Rules:
- Answer in English in 2 to 4 crisp, practical, friendly sentences.
- When discussing money or budgets, convert using the live NBP PLN exchange rate provided in the context.
- When discussing clothing/outfits, reference the live weather forecast from the context.`;

  // Drop leading assistant messages so Gemini contents always start with a "user" turn
  const firstUserIdx = history.findIndex((m) => m.role === "user");
  const validHistory = firstUserIdx >= 0 ? history.slice(firstUserIdx) : [];

  const contents = [
    ...validHistory.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    })),
    { role: "user", parts: [{ text: message }] },
  ];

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
            contents,
            generationConfig: {
              temperature: 0.6,
              maxOutputTokens: 260,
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
      const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (reply) {
        return NextResponse.json({ reply, source: "gemini", model });
      }
    } catch (e) {
      lastError = e instanceof Error ? e.message : String(e);
    }
  }

  return NextResponse.json({
    reply: `Concierge error (${lastError || "connection failed"}). Please double-check your GEMINI_API_KEY and try again.`,
    source: "fallback",
  });
}
