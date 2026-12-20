export interface TravelIntel {
  summaryBullets: string[];
  documents: {
    badge: string;
    details: string;
  };
  vaccines: {
    status: string;
    details: string;
  };
  safety: {
    level: 1 | 2 | 3 | 4;
    label: string;
    description: string;
  };
  firstTwoHours: {
    connectivity: string;
    airportTransfer: string;
    paymentsAndTipping: string;
    scamAlert: string;
  };
}

export const STARTER_PLACES = [
  { name: "New York", country: "United States", countryCode: "US", lat: 40.7128, lon: -74.006 },
  { name: "Tokyo", country: "Japan", countryCode: "JP", lat: 35.6762, lon: 139.6503 },
  { name: "Mexico City", country: "Mexico", countryCode: "MX", lat: 19.4326, lon: -99.1332 },
  { name: "Rome", country: "Italy", countryCode: "IT", lat: 41.9028, lon: 12.4964 },
];

const FALLBACK_INTEL: Record<string, TravelIntel> = {
  "new york": {
    summaryBullets: [
      "Fast-paced global metropolis with iconic skyline, Broadway, and world-class museums.",
      "Four distinct seasons: hot humid summers, crisp autumns, and chilly snowy winters.",
      "Ideal for foodies, culture lovers, and first-time US visitors who love walking.",
    ],
    documents: {
      badge: "Passport + ESTA",
      details: "Polish citizens need a biometric passport and an approved ESTA online authorization (apply at least 72h before departure; valid for 2 years, stays up to 90 days).",
    },
    vaccines: {
      status: "Routine only",
      details: "No mandatory vaccines from Poland. Keep routine immunizations (tetanus, MMR, flu) up to date.",
    },
    safety: {
      level: 1,
      label: "Exercise normal precautions",
      description: "Tourist areas in Manhattan and Brooklyn are busy and well-policed. Stay alert on late-night subway rides and watch belongings in crowds.",
    },
    firstTwoHours: {
      connectivity: "Buy a US eSIM (Airalo/Holafly) before takeoff; airport SIM kiosks charge a steep markup.",
      airportTransfer: "From JFK, take AirTrain + LIRR to Penn Station (~45 min) or use official yellow cabs (flat fare to Manhattan + tolls/tip).",
      paymentsAndTipping: "Tap-to-pay cards work almost everywhere (including subway OMNY). Tipping 18-20% at sit-down restaurants is socially mandatory.",
      scamAlert: "Ignore unofficial 'taxi' drivers approaching you inside the terminal and costumed characters in Times Square demanding cash for photos.",
    },
  },
  tokyo: {
    summaryBullets: [
      "Ultra-clean, futuristic megacity blending neon districts with serene centuries-old shrines.",
      "Humid summers, mild sunny winters, and magical cherry blossom / autumn foliage seasons.",
      "Perfect for solo travelers, food explorers, design geeks, and families.",
    ],
    documents: {
      badge: "Passport (Visa-free 90d)",
      details: "Polish citizens enter visa-free for tourism up to 90 days with a valid passport. Complete Visit Japan Web QR codes beforehand to breeze through customs.",
    },
    vaccines: {
      status: "Routine only",
      details: "No mandatory vaccinations required. Standard routine vaccines are sufficient for urban travel.",
    },
    safety: {
      level: 1,
      label: "Exercise normal precautions",
      description: "One of the safest major cities in the world with minimal street crime. Familiarize yourself with basic earthquake safety alerts.",
    },
    firstTwoHours: {
      connectivity: "Activate a Japan eSIM before landing or pick up a pocket Wi-Fi at Haneda/Narita arrivals.",
      airportTransfer: "Load a digital Suica/PASMO card into Apple Wallet (or grab a Welcome Suica) and ride the Narita Express or Tokyo Monorail straight into the city.",
      paymentsAndTipping: "Cards are widely accepted in cities, but carry 5,000-10,000 JPY cash from a 7-Eleven ATM for ramen shops and shrines. Never tip in Japan.",
      scamAlert: "Avoid street touts inviting you to bars in Kabukicho or Roppongi—they can lead to inflated drink bills.",
    },
  },
  "mexico city": {
    summaryBullets: [
      "Vibrant high-altitude capital (2,240m) bursting with street tacos, Frida Kahlo art, and leafy neighborhoods.",
      "Spring-like days year-round with cool evenings; rainy afternoon showers from June to October.",
      "Great for culinary travelers, history buffs, and digital nomads.",
    ],
    documents: {
      badge: "Passport (Visa-free 180d)",
      details: "Polish citizens do not need a visa for tourist stays up to 180 days. Passport must be valid for the duration of stay; keep your entry stamp/FMM safe.",
    },
    vaccines: {
      status: "Recommended: Hep A",
      details: "No mandatory vaccines from Poland. Hepatitis A, Tetanus, and Typhoid are commonly recommended for street-food lovers.",
    },
    safety: {
      level: 2,
      label: "Exercise increased caution",
      description: "Stick to central neighborhoods like Roma, Condesa, Polanco, and Coyoacán. Avoid flashing expensive jewelry and use app-based rides at night.",
    },
    firstTwoHours: {
      connectivity: "Grab a Telcel SIM at an OXXO convenience store or activate a Mexico eSIM before landing.",
      airportTransfer: "Use Uber or prepaid official airport taxi booths (Sitio) inside Terminal 1/2—never hail random street cabs outside arrivals.",
      paymentsAndTipping: "Cards work in cafes and restaurants, but cash (MXN) is essential for street tacos and markets. Tip 10-15% at sit-down spots.",
      scamAlert: "Avoid unofficial money changers and never drink tap water—always stick to bottled or filtered water.",
    },
  },
  london: {
    summaryBullets: [
      "Historic royal capital packed with free world-class museums, West End shows, and diverse neighborhoods.",
      "Mild, changeable weather with frequent light rain—layering is essential year-round.",
      "Ideal for weekend city breaks, culture lovers, and first-time international travelers.",
    ],
    documents: {
      badge: "Passport + UK ETA",
      details: "EU ID cards are no longer accepted for tourism. Polish citizens need a valid passport plus an electronic UK ETA approval applied for online before travel.",
    },
    vaccines: {
      status: "Routine only",
      details: "No mandatory vaccines required for travelers arriving from Poland.",
    },
    safety: {
      level: 1,
      label: "Exercise normal precautions",
      description: "Generally very safe; watch out for phone snatching near busy streets and keep bags zipped on the Underground.",
    },
    firstTwoHours: {
      connectivity: "Check if your Polish mobile plan includes UK roaming—many charge extra post-Brexit, so a UK eSIM can save money.",
      airportTransfer: "Take the Elizabeth Line or Piccadilly Line from Heathrow (tap your contactless card—no Oyster card needed).",
      paymentsAndTipping: "London is almost 100% contactless (even street markets). Restaurants often add a 12.5% discretionary service charge automatically.",
      scamAlert: "Avoid unlicensed minicabs outside stations and check phone grip near curb edges in Soho and Oxford Street.",
    },
  },
  rome: {
    summaryBullets: [
      "Open-air museum of ancient ruins, Renaissance art, lively piazzas, and unforgettable pasta.",
      "Hot dry summers and mild winters; spring and autumn offer the best sightseeing weather.",
      "Perfect for history lovers, couples, families, and food enthusiasts.",
    ],
    documents: {
      badge: "EU ID Card or Passport",
      details: "As an EU/Schengen destination, Polish citizens only need a valid Polish ID card (dowód osobisty) or passport. Bring your free EKUZ health card too.",
    },
    vaccines: {
      status: "Routine only",
      details: "No special vaccinations needed—routine EU immunizations are sufficient.",
    },
    safety: {
      level: 1,
      label: "Exercise normal precautions",
      description: "Very safe overall, with pickpocketing being the main annoyance around Termini station, the Colosseum, and crowded bus #64.",
    },
    firstTwoHours: {
      connectivity: "Polish SIM cards work seamlessly with EU 'Roam Like at Home'—no extra SIM needed.",
      airportTransfer: "From Fiumicino (FCO), take the Leonardo Express train to Termini (32 min, fixed price) or official white taxis with fixed city-center rates.",
      paymentsAndTipping: "Cards are accepted almost everywhere by law, though a few euros in cash help for espresso bars. Tipping isn't expected (watch for 'coperto' cover charge).",
      scamAlert: "Politely ignore bracelet sellers near tourist landmarks and 'skip-the-line' touts outside the Vatican or Colosseum.",
    },
  },
  bangkok: {
    summaryBullets: [
      "Dazzling sensory overload of golden temples, rooftop bars, canals, and legendary street food.",
      "Tropical heat year-round; cooler dry season runs Nov-Feb, monsoon rains peak May-Oct.",
      "Awesome for budget-savvy explorers, foodies, and Southeast Asia first-timers.",
    ],
    documents: {
      badge: "Passport (Visa-free 60d)",
      details: "Polish citizens enjoy visa-free entry for up to 60 days. Passport must be valid for at least 6 months from arrival; check Thailand Digital Arrival Card rules.",
    },
    vaccines: {
      status: "Recommended: Hep A & Typhoid",
      details: "No mandatory vaccines from Poland (Yellow Fever only if arriving from risk zones). Hepatitis A, Tetanus, and Typhoid are commonly recommended.",
    },
    safety: {
      level: 1,
      label: "Exercise normal precautions",
      description: "Very welcoming to tourists. Watch traffic when crossing streets, stay hydrated in the heat, and dress modestly at temples.",
    },
    firstTwoHours: {
      connectivity: "Pick up a tourist AIS/TrueMove SIM right at Suvarnabhumi arrivals or activate a Thailand eSIM before landing.",
      airportTransfer: "Take the fast Airport Rail Link to Phaya Thai or use Grab / official metered airport taxis (level 1 kiosk—insist on the meter).",
      paymentsAndTipping: "Malls take cards, but street food, markets, and taxis require Thai Baht cash. Note: Thai ATMs charge a ~220 THB withdrawal fee.",
      scamAlert: "If a tuk-tuk driver says the Grand Palace is 'closed today' and offers a cheap tour instead, smile and walk away—it's a classic gem-shop detour.",
    },
  },
};

export function getFallbackIntel(city: string, country: string): TravelIntel {
  const key = city.toLowerCase().trim();
  for (const [k, val] of Object.entries(FALLBACK_INTEL)) {
    if (key.includes(k) || k.includes(key)) {
      return val;
    }
  }
  return {
    summaryBullets: [
      `${city} (${country}) offers a distinctive blend of local culture, cuisine, and architecture.`,
      "Check the 10-day forecast widget on this dashboard to pack the right layers for your dates.",
      "Add your GEMINI_API_KEY in Vercel or the API Key button above for a custom live AI briefing.",
    ],
    documents: {
      badge: "Verify on gov.pl",
      details: `Entry requirements for Polish (EU) citizens traveling to ${country} depend on bilateral agreements. Always confirm passport validity and visa/eTA rules on gov.pl before booking.`,
    },
    vaccines: {
      status: "Check travel clinic",
      details: `Ensure routine vaccinations are current and review recommended vaccines for ${country} with a travel medicine doctor 4-6 weeks before departure.`,
    },
    safety: {
      level: 2,
      label: "Check MSZ Advisory",
      description: `Review the latest Polish Ministry of Foreign Affairs (MSZ) travel advisory for ${country} via the official gov.pl link below.`,
    },
    firstTwoHours: {
      connectivity: `Consider activating an international eSIM for ${country} before boarding so you have maps and messaging right at arrivals.`,
      airportTransfer: "Use official airport transit trains, licensed taxi desks inside the terminal, or trusted ride-hailing apps rather than unmarked rides.",
      paymentsAndTipping: "Carry a multi-currency card (e.g., Revolut/Wise) plus a small amount of local cash for transit and small shops.",
      scamAlert: "Avoid unofficial currency exchange booths with hidden fees and double-check taxi meters before departing the airport.",
    },
  };
}
