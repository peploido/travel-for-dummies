"use client";

import React, { useState, useEffect, useRef } from "react";
import { getPlugInfo, PlugInfo } from "@/data/plugs";
import { STARTER_PLACES, TravelIntel } from "@/data/fallbackIntel";
import {
  Search,
  MapPin,
  Car,
  Plug,
  Coins,
  CloudSun,
  FileCheck2,
  Syringe,
  ShieldAlert,
  ExternalLink,
  Sparkles,
  Luggage,
  CheckSquare,
  Square,
  PlaneLanding,
  MessageSquare,
  Send,
  Loader2,
  KeyRound,
  X,
  RefreshCw,
} from "lucide-react";

interface PlaceSelection {
  name: string;
  country: string;
  countryCode: string;
  lat: number;
  lon: number;
}

interface PhotoItem {
  url: string;
  alt: string;
  credit: string;
}

interface WeatherDay {
  date: string;
  dayName: string;
  code: number;
  max: number;
  min: number;
}

interface CurrencyInfo {
  code: string;
  name: string;
  symbol: string;
  rateToPln: number | null;
}

interface PackingItem {
  item: string;
  reason: string;
}

interface PreFlightTask {
  task: string;
  timing: string;
}

interface ChatMsg {
  role: "user" | "assistant";
  content: string;
}

const KEY_STORAGE = "travel_for_dummies_gemini_key";

function weatherCodeToMeta(code: number): { emoji: string; label: string } {
  if (code === 0) return { emoji: "☀️", label: "Clear" };
  if (code <= 3) return { emoji: "⛅", label: "Partly cloudy" };
  if (code <= 48) return { emoji: "🌫️", label: "Foggy" };
  if (code <= 67) return { emoji: "🌧️", label: "Rain" };
  if (code <= 77) return { emoji: "❄️", label: "Snow" };
  if (code <= 82) return { emoji: "🌦️", label: "Showers" };
  return { emoji: "⛈️", label: "Storms" };
}

function SocketVisual({ types }: { types: string[] }) {
  const primary = types[0] || "C";
  const isFlat = primary === "A" || primary === "B" || primary === "I";
  const isUK = primary === "G";
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" fill="none" className="shrink-0">
      <rect x="2" y="2" width="40" height="40" rx="12" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="1.5" />
      {isUK ? (
        <>
          <rect x="19.5" y="10" width="5" height="8" rx="1" fill="#334155" />
          <rect x="10" y="25" width="8" height="4.5" rx="1" fill="#334155" />
          <rect x="26" y="25" width="8" height="4.5" rx="1" fill="#334155" />
        </>
      ) : isFlat ? (
        <>
          <rect x="14" y="14" width="3.5" height="12" rx="1" fill="#334155" />
          <rect x="26.5" y="14" width="3.5" height="12" rx="1" fill="#334155" />
          <circle cx="22" cy="31" r="2.5" fill="#64748B" />
        </>
      ) : (
        <>
          <circle cx="15.5" cy="22" r="3" fill="#334155" />
          <circle cx="28.5" cy="22" r="3" fill="#334155" />
          <circle cx="22" cy="14" r="1.8" fill="#94A3B8" />
        </>
      )}
    </svg>
  );
}

export default function TravelApp() {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<PlaceSelection[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchingPlaces, setSearchingPlaces] = useState(false);

  const [place, setPlace] = useState<PlaceSelection | null>(null);

  // Per-widget loading states for snappy progressive rendering
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [photosLoading, setPhotosLoading] = useState(false);

  const [drivingSide, setDrivingSide] = useState<string | null>(null);
  const [currency, setCurrency] = useState<CurrencyInfo | null>(null);
  const [countryLoading, setCountryLoading] = useState(false);

  const [plugInfo, setPlugInfo] = useState<PlugInfo | null>(null);

  const [weather, setWeather] = useState<WeatherDay[]>([]);
  const [weatherLoading, setWeatherLoading] = useState(false);

  const [intel, setIntel] = useState<TravelIntel | null>(null);
  const [intelLoading, setIntelLoading] = useState(false);
  const [intelSource, setIntelSource] = useState<"gemini" | "fallback" | null>(null);
  const [intelWarning, setIntelWarning] = useState<string | null>(null);

  // Agent 1: Smart Packing & Pre-Flight
  const [tripDays, setTripDays] = useState<3 | 5 | 10>(5);
  const [luggage, setLuggage] = useState<"carry-on" | "checked">("carry-on");
  const [packingLoading, setPackingLoading] = useState(false);
  const [packingItems, setPackingItems] = useState<PackingItem[]>([]);
  const [preFlightTasks, setPreFlightTasks] = useState<PreFlightTask[]>([]);
  const [checkedKeys, setCheckedKeys] = useState<Record<string, boolean>>({});

  // Agent 2: Grounded Concierge Chat
  const [chatMessages, setChatMessages] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  // Optional API Key modal
  const [apiKey, setApiKey] = useState("");
  const [keyDraft, setKeyDraft] = useState("");
  const [keyModalOpen, setKeyModalOpen] = useState(false);

  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY_STORAGE) || "";
      if (saved) {
        setApiKey(saved);
        setKeyDraft(saved);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fast server-side autocomplete via /api/places (Open-Meteo Geocoding + Photon fallback)
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }
    // Avoid re-searching when input already matches the selected place label
    if (place && trimmed === `${place.name}, ${place.country}`) {
      return;
    }
    const timer = setTimeout(async () => {
      setSearchingPlaces(true);
      try {
        const res = await fetch(`/api/places?q=${encodeURIComponent(trimmed)}`);
        if (!res.ok) return;
        const data = await res.json();
        setSuggestions(data.places || []);
        setDropdownOpen((data.places || []).length > 0);
      } catch {
        setSuggestions([]);
      } finally {
        setSearchingPlaces(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query, place]);

  function buildWeatherSummary(days: WeatherDay[]): string {
    if (days.length === 0) return "Weather unavailable";
    const minT = Math.min(...days.map((d) => d.min));
    const maxT = Math.max(...days.map((d) => d.max));
    const rainyDays = days
      .filter((d) => d.code >= 51)
      .map((d) => d.dayName);
    return `${minT}°C to ${maxT}°C over next 10 days${
      rainyDays.length > 0 ? `, rain expected on ${rainyDays.slice(0, 3).join(", ")}` : ", mostly dry"
    }`;
  }

  function buildDashboardContext(): string {
    const wSum = buildWeatherSummary(weather);
    const curSum = currency
      ? currency.rateToPln
        ? `${currency.code} (${currency.name}), 1 ${currency.code} = ${currency.rateToPln.toFixed(2)} PLN, 100 PLN = ${(100 / currency.rateToPln).toFixed(1)} ${currency.code}`
        : `${currency.code} (${currency.name})`
      : "Unknown currency";
    const plugSum = plugInfo
      ? `${plugInfo.needsAdapterFromPoland ? "Adapter required" : "No adapter needed"} (Type ${plugInfo.types.join("/")}, ${plugInfo.voltage})`
      : "Unknown plugs";
    return [
      `Weather: ${wSum}`,
      `Currency: ${curSum}`,
      `Power Plugs: ${plugSum}`,
      `Driving side: ${drivingSide || "Unknown"}`,
      `Documents (Polish EU citizen): ${intel?.documents.badge} - ${intel?.documents.details || ""}`,
      `Safety Level: ${intel?.safety.level || "?"}/4 (${intel?.safety.label || ""})`,
    ].join(" | ");
  }

  function selectPlace(selected: PlaceSelection) {
    setPlace(selected);
    setQuery(`${selected.name}, ${selected.country}`);
    setDropdownOpen(false);
    setSuggestions([]);

    // Instant local widgets
    setPlugInfo(getPlugInfo(selected.countryCode));
    setPackingItems([]);
    setPreFlightTasks([]);
    setCheckedKeys({});
    setIntelWarning(null);
    setChatMessages([
      {
        role: "assistant",
        content: `Hi! I'm your grounded concierge for ${selected.name}. I can see your live 10-day weather, NBP PLN exchange rate, plugs, and safety status—ask me anything!`,
      },
    ]);

    // Independent progressive loading for every external API
    setPhotos([]);
    setPhotosLoading(true);
    fetch(`/api/photos?q=${encodeURIComponent(`${selected.name} ${selected.country}`)}`)
      .then((r) => (r.ok ? r.json() : { photos: [] }))
      .then((d) => setPhotos(d.photos || []))
      .catch(() => setPhotos([]))
      .finally(() => setPhotosLoading(false));

    setWeather([]);
    setWeatherLoading(true);
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${selected.lat}&longitude=${selected.lon}&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=10`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d?.daily?.time) return;
        const days: WeatherDay[] = d.daily.time.map((dateStr: string, idx: number) => {
          const dt = new Date(dateStr + "T12:00:00");
          const dayName = idx === 0 ? "Today" : dt.toLocaleDateString("en-US", { weekday: "short" });
          return {
            date: dateStr,
            dayName,
            code: d.daily.weathercode[idx],
            max: Math.round(d.daily.temperature_2m_max[idx]),
            min: Math.round(d.daily.temperature_2m_min[idx]),
          };
        });
        setWeather(days);
      })
      .catch(() => setWeather([]))
      .finally(() => setWeatherLoading(false));

    setDrivingSide(null);
    setCurrency(null);
    setCountryLoading(true);
    fetch(`/api/country-info?code=${encodeURIComponent(selected.countryCode)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.drivingSide) setDrivingSide(d.drivingSide);
        if (d?.currency) setCurrency(d.currency);
      })
      .catch(() => {})
      .finally(() => setCountryLoading(false));

    setIntel(null);
    setIntelLoading(true);
    fetch("/api/travel-intel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify({
        city: selected.name,
        country: selected.country,
        apiKey: apiKey || undefined,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.intel) setIntel(d.intel);
        setIntelSource(d.source || "fallback");
        setIntelWarning(d.warning || null);
      })
      .catch(() => {})
      .finally(() => setIntelLoading(false));
  }

  async function runPackingAgent() {
    if (!place) return;
    setPackingLoading(true);
    setCheckedKeys({});
    try {
      const res = await fetch("/api/packing-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          city: place.name,
          country: place.country,
          tripDays,
          luggage,
          weatherSummary: buildWeatherSummary(weather),
          plugSummary: plugInfo
            ? `${plugInfo.needsAdapterFromPoland ? "Adapter required" : "No adapter needed"}: Type ${plugInfo.types.join("/")} (${plugInfo.voltage})`
            : "Universal adapter",
          documentsSummary: intel ? `${intel.documents.badge} - ${intel.documents.details}` : "Check gov.pl",
          vaccinesSummary: intel ? `${intel.vaccines.status} - ${intel.vaccines.details}` : "Routine vaccines",
          apiKey: apiKey || undefined,
        }),
      });
      const data = await res.json();
      setPackingItems(data.packingItems || []);
      setPreFlightTasks(data.preFlightTasks || []);
    } finally {
      setPackingLoading(false);
    }
  }

  async function sendConciergeMessage(text: string) {
    const clean = text.trim();
    if (!clean || !place || chatLoading) return;
    setChatMessages((prev) => [...prev, { role: "user", content: clean }]);
    setChatInput("");
    setChatLoading(true);
    try {
      const res = await fetch("/api/concierge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          city: place.name,
          country: place.country,
          message: clean,
          history: chatMessages,
          context: buildDashboardContext(),
          apiKey: apiKey || undefined,
        }),
      });
      const data = await res.json();
      setChatMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply || "Have a wonderful trip!" },
      ]);
    } catch {
      setChatMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Could not reach the concierge right now." },
      ]);
    } finally {
      setChatLoading(false);
    }
  }

  function saveApiKey() {
    const trimmed = keyDraft.trim();
    setApiKey(trimmed);
    try {
      if (trimmed) localStorage.setItem(KEY_STORAGE, trimmed);
      else localStorage.removeItem(KEY_STORAGE);
    } catch {
      // ignore
    }
    setKeyModalOpen(false);
  }

  const safetyColor =
    intel?.safety.level === 1
      ? "bg-emerald-50 border-emerald-200 text-emerald-800"
      : intel?.safety.level === 2
      ? "bg-amber-50 border-amber-200 text-amber-900"
      : intel?.safety.level === 3
      ? "bg-orange-50 border-orange-200 text-orange-900"
      : "bg-rose-50 border-rose-200 text-rose-900";

  const safetyDot =
    intel?.safety.level === 1
      ? "bg-emerald-500"
      : intel?.safety.level === 2
      ? "bg-amber-400"
      : intel?.safety.level === 3
      ? "bg-orange-500"
      : "bg-rose-600";

  const quickQuestions = place
    ? [
        `Is 2,000 PLN enough for food for 4 days in ${place.name}?`,
        `What should I wear based on the 10-day forecast?`,
        `Can I drink the tap water in ${place.name}?`,
      ]
    : [];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              setPlace(null);
              setQuery("");
            }}
            className="flex items-center gap-2.5 text-left"
          >
            <svg width="36" height="36" viewBox="0 0 40 40" fill="none">
              <rect width="40" height="40" rx="12" fill="#0F172A" />
              <circle cx="20" cy="20" r="11" stroke="#38BDF8" strokeWidth="2" />
              <path d="M24.5 15.5L22 22L15.5 24.5L18 18L24.5 15.5Z" fill="#FACC15" />
            </svg>
            <span className="font-extrabold text-lg tracking-tight text-slate-900">
              Travel for Dummies
            </span>
          </button>

          <div className="flex items-center gap-2.5">
            {place && intelSource && (
              <span
                className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                  intelSource === "gemini"
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-amber-50 text-amber-800 border border-amber-200"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                {intelSource === "gemini" ? "Live Gemini AI" : "Demo Mode"}
              </span>
            )}
            <button
              type="button"
              onClick={() => setKeyModalOpen(true)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition ${
                apiKey
                  ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              {apiKey ? "Key Set" : "API Key"}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        {/* Search Bar Section */}
        <div
          ref={searchBoxRef}
          className={`transition-all ${
            place ? "mb-8" : "max-w-2xl mx-auto text-center py-16 sm:py-24"
          }`}
        >
          {!place && (
            <div className="space-y-4 mb-8">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-900 text-white text-xs font-bold tracking-wide">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Smart Travel Briefing for EU Travelers
              </span>
              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
                Where are you flying next?
              </h1>
              <p className="text-slate-500 text-base sm:text-lg max-w-lg mx-auto">
                Live weather, PLN currency rates, power plugs, Polish/EU entry rules, and AI packing &amp; survival agents in one clean Bento Grid.
              </p>
            </div>
          )}

          <div className="relative max-w-2xl mx-auto">
            <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onFocus={() => suggestions.length > 0 && setDropdownOpen(true)}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type any city, e.g. Lisbon, Tokyo, Bangkok, Paris..."
              className="w-full pl-12 pr-12 py-4 rounded-2xl border border-slate-200 bg-white shadow-sm text-base focus:outline-none focus:ring-2 focus:ring-slate-900 transition"
            />
            {searchingPlaces && (
              <Loader2 className="w-4 h-4 text-slate-400 animate-spin absolute right-4 top-1/2 -translate-y-1/2" />
            )}

            {dropdownOpen && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden z-40 text-left">
                {suggestions.map((s, idx) => (
                  <button
                    key={`${s.name}-${s.lat}-${idx}`}
                    type="button"
                    onClick={() => selectPlace(s)}
                    className="w-full px-4 py-3 hover:bg-slate-50 flex items-center justify-between gap-3 border-b last:border-b-0 border-slate-100 transition"
                  >
                    <span className="flex items-center gap-2.5">
                      <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="font-semibold text-slate-900">{s.name}</span>
                      <span className="text-sm text-slate-500">{s.country}</span>
                    </span>
                    <span className="text-xs font-bold text-slate-400">{s.countryCode}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {!place && (
            <div className="flex flex-wrap justify-center gap-2.5 mt-6">
              {STARTER_PLACES.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => selectPlace(p)}
                  className="px-4 py-2 rounded-full bg-white hover:bg-slate-900 hover:text-white border border-slate-200 text-sm font-semibold text-slate-700 shadow-sm transition"
                >
                  {p.name}, {p.countryCode}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Warning Banner when in fallback mode */}
        {place && intelWarning && (
          <div className="mb-6 bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl p-3.5 flex items-center justify-between gap-3 text-xs sm:text-sm">
            <span>{intelWarning}</span>
            <button
              type="button"
              onClick={() => setKeyModalOpen(true)}
              className="shrink-0 px-3 py-1.5 rounded-lg bg-amber-500 text-white text-xs font-bold hover:bg-amber-600"
            >
              Set Key
            </button>
          </div>
        )}

        {/* BENTO GRID DASHBOARD (Progressive rendering!) */}
        {place && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* 1. HEADER & 3 PHOTOS */}
            <div className="md:col-span-12 bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Destination Briefing
                  </p>
                  <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                    {place.name}{" "}
                    <span className="font-semibold text-slate-400 text-2xl">
                      {place.country}
                    </span>
                  </h2>
                </div>
                <span className="text-xs font-semibold text-slate-400">
                  {place.lat.toFixed(2)}°, {place.lon.toFixed(2)}°
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {photosLoading
                  ? [0, 1, 2].map((i) => (
                      <div key={i} className="aspect-[16/10] rounded-2xl bg-slate-200/70 animate-pulse" />
                    ))
                  : photos.length > 0
                  ? photos.map((p, idx) => (
                      <div
                        key={idx}
                        className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-slate-100 group"
                      >
                        <img
                          src={p.url}
                          alt={p.alt}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                        />
                        <span className="absolute bottom-2 left-2 text-[10px] font-medium bg-black/55 text-white px-2 py-0.5 rounded-full backdrop-blur-sm">
                          {p.credit}
                        </span>
                      </div>
                    ))
                  : [0, 1, 2].map((i) => (
                      <div
                        key={i}
                        className={`aspect-[16/10] rounded-2xl flex items-end p-4 text-white font-bold text-sm ${
                          i === 0
                            ? "bg-gradient-to-br from-slate-800 to-sky-700"
                            : i === 1
                            ? "bg-gradient-to-br from-indigo-700 to-violet-500"
                            : "bg-gradient-to-br from-amber-500 to-rose-500"
                        }`}
                      >
                        {place.name}
                      </div>
                    ))}
              </div>
            </div>

            {/* 2. 3-BULLET SUMMARY */}
            <div className="md:col-span-6 bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 space-y-3">
              <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-4 h-4 text-amber-500" /> The Place in 3 Bullets
              </div>
              {intelLoading ? (
                <div className="space-y-2.5 animate-pulse">
                  <div className="h-4 bg-slate-200 rounded-full w-full" />
                  <div className="h-4 bg-slate-200 rounded-full w-5/6" />
                  <div className="h-4 bg-slate-200 rounded-full w-4/6" />
                </div>
              ) : (
                <ul className="space-y-2.5 text-sm sm:text-base text-slate-700">
                  {(intel?.summaryBullets || []).map((b, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="w-2 h-2 rounded-full bg-slate-900 mt-2 shrink-0" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* 3. DRIVING SIDE */}
            <div className="md:col-span-3 bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 flex flex-col justify-between gap-4">
              <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <Car className="w-4 h-4 text-sky-500" /> Driving Side
              </div>
              {countryLoading ? (
                <div className="h-10 bg-slate-200 rounded-xl animate-pulse" />
              ) : (
                <div>
                  <p className="text-xl font-extrabold text-slate-900">
                    {drivingSide || "Unavailable"}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {drivingSide === "Left-hand traffic"
                      ? "Opposite to Poland — look right first when crossing!"
                      : "Same side as Poland (drive on the right)."}
                  </p>
                </div>
              )}
            </div>

            {/* 4. POWER PLUGS */}
            <div className="md:col-span-3 bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 flex flex-col justify-between gap-3">
              <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <Plug className="w-4 h-4 text-amber-500" /> Power Plugs
              </div>
              {plugInfo && (
                <>
                  <div className="flex items-center gap-3">
                    <SocketVisual types={plugInfo.types} />
                    <div>
                      <p className="font-extrabold text-slate-900">
                        Type {plugInfo.types.join(" / ")}
                      </p>
                      <p className="text-xs text-slate-500">
                        {plugInfo.voltage} • {plugInfo.frequency}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`inline-flex w-fit px-2.5 py-1 rounded-full text-xs font-bold ${
                      plugInfo.needsAdapterFromPoland
                        ? "bg-amber-100 text-amber-800"
                        : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {plugInfo.needsAdapterFromPoland
                      ? `Adapter required: Type ${plugInfo.types[0]}`
                      : "No adapter needed (from PL)"}
                  </span>
                </>
              )}
            </div>

            {/* 5. CURRENCY & PLN EXCHANGE RATE */}
            <div className="md:col-span-4 bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 space-y-3">
              <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <Coins className="w-4 h-4 text-emerald-500" /> Currency &amp; PLN Rate
              </div>
              {countryLoading ? (
                <div className="space-y-2 animate-pulse">
                  <div className="h-7 bg-slate-200 rounded-xl w-1/2" />
                  <div className="h-14 bg-slate-100 rounded-2xl w-full" />
                </div>
              ) : currency ? (
                <div className="space-y-2">
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-extrabold text-slate-900">
                      {currency.code}
                    </span>
                    <span className="text-sm text-slate-500">
                      {currency.name} ({currency.symbol})
                    </span>
                  </div>
                  {currency.rateToPln ? (
                    currency.code === "PLN" ? (
                      <p className="text-sm text-emerald-700 font-semibold">
                        Home currency — no conversion needed!
                      </p>
                    ) : (
                      <div className="bg-slate-50 rounded-2xl p-3 space-y-1 text-sm font-semibold text-slate-800">
                        <p>1 {currency.code} ≈ {currency.rateToPln.toFixed(2)} PLN</p>
                        <p className="text-slate-500">
                          100 PLN ≈ {(100 / currency.rateToPln).toFixed(1)} {currency.code}
                        </p>
                      </div>
                    )
                  ) : (
                    <p className="text-xs text-slate-500">
                      Live NBP rate unavailable for {currency.code}.
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-slate-500">Currency info unavailable.</p>
              )}
            </div>

            {/* 6. 10-DAY WEATHER FORECAST */}
            <div className="md:col-span-8 bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-wider">
                  <CloudSun className="w-4 h-4 text-sky-500" /> 10-Day Forecast
                </span>
                <span className="text-[11px] text-slate-400">Open-Meteo live</span>
              </div>
              {weatherLoading ? (
                <div className="flex gap-2.5 overflow-hidden">
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="min-w-[78px] h-24 rounded-2xl bg-slate-100 animate-pulse" />
                  ))}
                </div>
              ) : weather.length > 0 ? (
                <div className="flex gap-2.5 overflow-x-auto pb-1">
                  {weather.map((d) => {
                    const meta = weatherCodeToMeta(d.code);
                    return (
                      <div
                        key={d.date}
                        className="min-w-[78px] bg-slate-50 border border-slate-100 rounded-2xl p-3 text-center flex flex-col items-center gap-1"
                      >
                        <span className="text-xs font-bold text-slate-600">{d.dayName}</span>
                        <span className="text-2xl my-0.5" title={meta.label}>
                          {meta.emoji}
                        </span>
                        <span className="text-xs font-extrabold text-slate-900">
                          {d.max}° <span className="font-medium text-slate-400">{d.min}°</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-slate-500">Forecast unavailable right now.</p>
              )}
            </div>

            {/* 7. ENTRY DOCUMENTS (POLAND / EU) */}
            <div className="md:col-span-4 bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-wider">
                  <FileCheck2 className="w-4 h-4 text-indigo-500" /> Documents (PL / EU)
                </div>
                {intelLoading ? (
                  <div className="space-y-2 animate-pulse">
                    <div className="h-6 bg-slate-200 rounded-full w-1/2" />
                    <div className="h-12 bg-slate-100 rounded-xl w-full" />
                  </div>
                ) : (
                  <>
                    <span className="inline-flex px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-extrabold">
                      {intel?.documents.badge || "Verify before travel"}
                    </span>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {intel?.documents.details}
                    </p>
                  </>
                )}
              </div>
              <a
                href="https://www.gov.pl/web/dyplomacja/informacje-dla-podrozujacych"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:underline pt-1"
              >
                Verify on gov.pl (MSZ) <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            {/* 8. VACCINATIONS */}
            <div className="md:col-span-4 bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 space-y-2.5">
              <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <Syringe className="w-4 h-4 text-teal-500" /> Vaccinations
              </div>
              {intelLoading ? (
                <div className="space-y-2 animate-pulse">
                  <div className="h-6 bg-slate-200 rounded-full w-1/2" />
                  <div className="h-12 bg-slate-100 rounded-xl w-full" />
                </div>
              ) : (
                <>
                  <span className="inline-flex px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-extrabold">
                    {intel?.vaccines.status || "Routine"}
                  </span>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {intel?.vaccines.details}
                  </p>
                </>
              )}
            </div>

            {/* 9. EMBASSY / MSZ ADVISORY */}
            <div className="md:col-span-4 bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-wider">
                  <ShieldAlert className="w-4 h-4 text-rose-500" /> Safety Advisory (MSZ)
                </div>
                {intelLoading ? (
                  <div className="space-y-2 animate-pulse">
                    <div className="h-6 bg-slate-200 rounded-full w-2/3" />
                    <div className="h-12 bg-slate-100 rounded-xl w-full" />
                  </div>
                ) : (
                  <>
                    {intel && (
                      <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-extrabold ${safetyColor}`}>
                        <span className={`w-2 h-2 rounded-full ${safetyDot}`} />
                        Level {intel.safety.level}/4 — {intel.safety.label}
                      </div>
                    )}
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {intel?.safety.description}
                    </p>
                  </>
                )}
              </div>
              <a
                href="https://www.gov.pl/web/dyplomacja/informacje-dla-podrozujacych"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:underline pt-1"
              >
                Official MSZ Warnings <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            {/* AGENT FEATURE #1: SMART PACKING & PRE-FLIGHT AGENT */}
            <div className="md:col-span-6 bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 space-y-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600">
                  <Luggage className="w-4 h-4" /> AI Agent 1
                </span>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Smart Packing &amp; Pre-Flight Agent
                </h3>
              </div>

              <p className="text-xs text-slate-500">
                Synthesizes your live 10-day forecast, power plugs, entry documents, and vaccines into a tailored checklist.
              </p>

              <div className="flex flex-wrap items-center gap-2">
                {([3, 5, 10] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setTripDays(d)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                      tripDays === d
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {d} days
                  </button>
                ))}
                <span className="text-slate-300">|</span>
                {(["carry-on", "checked"] as const).map((bag) => (
                  <button
                    key={bag}
                    type="button"
                    onClick={() => setLuggage(bag)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border capitalize transition ${
                      luggage === bag
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {bag}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={runPackingAgent}
                  disabled={packingLoading}
                  className="ml-auto inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition"
                >
                  {packingLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" />
                  )}
                  Generate Checklist
                </button>
              </div>

              {(packingItems.length > 0 || preFlightTasks.length > 0) && (
                <div className="space-y-4 pt-2 border-t border-slate-100">
                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                      What to Pack
                    </h4>
                    <div className="space-y-1.5">
                      {packingItems.map((p, idx) => {
                        const k = `pack-${idx}`;
                        const done = !!checkedKeys[k];
                        return (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setCheckedKeys((prev) => ({ ...prev, [k]: !prev[k] }))}
                            className="w-full text-left flex items-start gap-2.5 p-2 rounded-xl hover:bg-slate-50 transition"
                          >
                            {done ? (
                              <CheckSquare className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                            )}
                            <div className={done ? "line-through text-slate-400" : ""}>
                              <p className="text-sm font-semibold text-slate-800">{p.item}</p>
                              <p className="text-xs text-slate-500">{p.reason}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                      Pre-Flight To-Do
                    </h4>
                    <div className="space-y-1.5">
                      {preFlightTasks.map((t, idx) => {
                        const k = `task-${idx}`;
                        const done = !!checkedKeys[k];
                        return (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setCheckedKeys((prev) => ({ ...prev, [k]: !prev[k] }))}
                            className="w-full text-left flex items-start gap-2.5 p-2 rounded-xl hover:bg-slate-50 transition"
                          >
                            {done ? (
                              <CheckSquare className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                            )}
                            <div className={done ? "line-through text-slate-400" : ""}>
                              <p className="text-sm font-semibold text-slate-800">{t.task}</p>
                              <p className="text-xs text-indigo-600 font-medium">{t.timing}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* AGENT FEATURE #2: FIRST 2 HOURS SURVIVAL + GROUNDED CONCIERGE */}
            <div className="md:col-span-6 space-y-5">
              <div className="bg-slate-900 text-white rounded-3xl p-6 space-y-3.5 shadow-sm">
                <div className="flex items-center gap-2 text-amber-300 text-xs font-bold uppercase tracking-wider">
                  <PlaneLanding className="w-4 h-4" /> First 2 Hours After Landing
                </div>
                {intelLoading ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-pulse">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="h-20 bg-white/10 rounded-2xl" />
                    ))}
                  </div>
                ) : intel?.firstTwoHours ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs leading-relaxed">
                    <div className="bg-white/10 rounded-2xl p-3">
                      <p className="font-bold text-sky-300 mb-1">Internet &amp; eSIM</p>
                      <p className="text-slate-200">{intel.firstTwoHours.connectivity}</p>
                    </div>
                    <div className="bg-white/10 rounded-2xl p-3">
                      <p className="font-bold text-emerald-300 mb-1">Airport to Center</p>
                      <p className="text-slate-200">{intel.firstTwoHours.airportTransfer}</p>
                    </div>
                    <div className="bg-white/10 rounded-2xl p-3">
                      <p className="font-bold text-amber-300 mb-1">Card, Cash &amp; Tips</p>
                      <p className="text-slate-200">{intel.firstTwoHours.paymentsAndTipping}</p>
                    </div>
                    <div className="bg-white/10 rounded-2xl p-3">
                      <p className="font-bold text-rose-300 mb-1">Scam Alert</p>
                      <p className="text-slate-200">{intel.firstTwoHours.scamAlert}</p>
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm flex flex-col h-80 overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
                  <span className="flex items-center gap-2 font-extrabold text-sm text-slate-900">
                    <MessageSquare className="w-4 h-4 text-indigo-600" /> AI Agent 2: Grounded Concierge
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400">
                    Live PLN + Weather context
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-2.5 text-sm">
                  {chatMessages.map((m, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-2xl max-w-[90%] leading-relaxed ${
                        m.role === "user"
                          ? "bg-slate-900 text-white ml-auto rounded-br-sm"
                          : "bg-slate-100 text-slate-800 mr-auto rounded-bl-sm"
                      }`}
                    >
                      {m.content}
                    </div>
                  ))}
                  {chatLoading && (
                    <div className="bg-slate-100 text-slate-500 p-3 rounded-2xl w-fit text-xs inline-flex items-center gap-1.5">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Checking live context...
                    </div>
                  )}
                </div>

                <div className="px-3 pb-2 flex gap-1.5 overflow-x-auto">
                  {quickQuestions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendConciergeMessage(q)}
                      className="shrink-0 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition"
                    >
                      {q}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendConciergeMessage(chatInput);
                  }}
                  className="p-2.5 border-t border-slate-100 flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={`Ask about budget in PLN, weather, etiquette...`}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  <button
                    type="submit"
                    disabled={chatLoading || !chatInput.trim()}
                    className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white transition"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200/80 bg-white py-6 px-4 text-center text-xs text-slate-500 space-y-1">
        <p>
          Data sources: Open-Meteo • Photon (OpenStreetMap) • REST Countries • NBP API • Unsplash / Wikimedia Commons • Gemini AI
        </p>
        <p className="text-slate-400">
          Disclaimer: Always double-check visa, entry, health, and safety requirements before departure on{" "}
          <a
            href="https://www.gov.pl/web/dyplomacja/informacje-dla-podrozujacych"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-slate-600"
          >
            gov.pl (MSZ)
          </a>
          .
        </p>
      </footer>

      {/* API Key Modal */}
      {keyModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setKeyModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-slate-900 flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-slate-900" /> Gemini API Key
              </h3>
              <button
                type="button"
                onClick={() => setKeyModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              For production on Vercel, add <strong>GEMINI_API_KEY</strong> in{" "}
              <em>Project Settings → Environment Variables</em> and{" "}
              <strong>Redeploy</strong>. You can also paste a key here to test live AI briefings &amp; agents immediately in your browser.
            </p>
            <input
              type="password"
              value={keyDraft}
              onChange={(e) => setKeyDraft(e.target.value)}
              placeholder="AIza..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setKeyDraft("");
                  setApiKey("");
                  try { localStorage.removeItem(KEY_STORAGE); } catch {}
                  setKeyModalOpen(false);
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={saveApiKey}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
              >
                Save Key
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
