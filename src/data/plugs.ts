export interface PlugInfo {
  types: string[];
  voltage: string;
  frequency: string;
  needsAdapterFromPoland: boolean;
  note: string;
}

const PLUG_MAP: Record<string, PlugInfo> = {
  PL: { types: ["C", "E"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: false, note: "Home standard (Type C / E)." },
  US: { types: ["A", "B"], voltage: "120V", frequency: "60Hz", needsAdapterFromPoland: true, note: "Flat pins. Most phone/laptop chargers handle 120V automatically." },
  CA: { types: ["A", "B"], voltage: "120V", frequency: "60Hz", needsAdapterFromPoland: true, note: "Flat pins (same as US)." },
  MX: { types: ["A", "B"], voltage: "127V", frequency: "60Hz", needsAdapterFromPoland: true, note: "US-style flat pins. Bring a Type A/B adapter." },
  JP: { types: ["A", "B"], voltage: "100V", frequency: "50/60Hz", needsAdapterFromPoland: true, note: "Two flat ungrounded pins (Type A). Bring a Type A adapter." },
  GB: { types: ["G"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: true, note: "Three rectangular British pins (Type G)." },
  IE: { types: ["G"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: true, note: "Three rectangular pins (Type G)." },
  MT: { types: ["G"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: true, note: "British-style Type G sockets." },
  CY: { types: ["G"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: true, note: "British-style Type G sockets." },
  AE: { types: ["G"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: true, note: "British-style Type G sockets." },
  SG: { types: ["G"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: true, note: "British-style Type G sockets." },
  MY: { types: ["G"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: true, note: "British-style Type G sockets." },
  HK: { types: ["G"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: true, note: "British-style Type G sockets." },
  AU: { types: ["I"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: true, note: "Angled flat pins (Type I)." },
  NZ: { types: ["I"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: true, note: "Angled flat pins (Type I)." },
  CN: { types: ["A", "C", "I"], voltage: "220V", frequency: "50Hz", needsAdapterFromPoland: true, note: "Many hotels accept Type C, but a universal Type A/I adapter is recommended." },
  TH: { types: ["A", "B", "C", "O"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: false, note: "Hybrid sockets fit Polish Type C plugs; a universal adapter is handy for grounded Type E." },
  VN: { types: ["A", "C"], voltage: "220V", frequency: "50Hz", needsAdapterFromPoland: false, note: "Two-pin Polish Type C plugs fit most outlets directly." },
  KR: { types: ["C", "F"], voltage: "220V", frequency: "60Hz", needsAdapterFromPoland: false, note: "Same round two-pin sockets as Poland." },
  ID: { types: ["C", "F"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: false, note: "Compatible with Polish Type C/E plugs." },
  IN: { types: ["C", "D", "M"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: true, note: "Type C sometimes fits, but Type D adapter is strongly recommended." },
  IT: { types: ["C", "F", "L"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: false, note: "Standard two-pin Polish plugs fit Type C/F; older Type L outlets may need a small adapter." },
  CH: { types: ["C", "J"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: true, note: "Thin Type C phone chargers fit, but thicker grounded Type E plugs need a Type J adapter." },
  DE: { types: ["C", "F"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: false, note: "Fully compatible with Polish plugs." },
  FR: { types: ["C", "E"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: false, note: "Identical to Polish sockets." },
  ES: { types: ["C", "F"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: false, note: "Fully compatible with Polish plugs." },
  PT: { types: ["C", "F"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: false, note: "Fully compatible with Polish plugs." },
  NL: { types: ["C", "F"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: false, note: "Fully compatible with Polish plugs." },
  BE: { types: ["C", "E"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: false, note: "Identical to Polish sockets." },
  AT: { types: ["C", "F"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: false, note: "Fully compatible with Polish plugs." },
  CZ: { types: ["C", "E"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: false, note: "Identical to Polish sockets." },
  SK: { types: ["C", "E"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: false, note: "Identical to Polish sockets." },
  HU: { types: ["C", "F"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: false, note: "Fully compatible with Polish plugs." },
  GR: { types: ["C", "F"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: false, note: "Fully compatible with Polish plugs." },
  HR: { types: ["C", "F"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: false, note: "Fully compatible with Polish plugs." },
  SE: { types: ["C", "F"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: false, note: "Fully compatible with Polish plugs." },
  NO: { types: ["C", "F"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: false, note: "Fully compatible with Polish plugs." },
  DK: { types: ["C", "E", "K"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: false, note: "Compatible with Polish Type C/E plugs." },
  FI: { types: ["C", "F"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: false, note: "Fully compatible with Polish plugs." },
  IS: { types: ["C", "F"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: false, note: "Fully compatible with Polish plugs." },
  TR: { types: ["C", "F"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: false, note: "Fully compatible with Polish plugs." },
  EG: { types: ["C", "F"], voltage: "220V", frequency: "50Hz", needsAdapterFromPoland: false, note: "Compatible with Polish plugs." },
  MA: { types: ["C", "E"], voltage: "220V", frequency: "50Hz", needsAdapterFromPoland: false, note: "Identical to Polish sockets." },
  ZA: { types: ["C", "D", "M", "N"], voltage: "230V", frequency: "50Hz", needsAdapterFromPoland: true, note: "Large three-round-pin Type M adapter required." },
  BR: { types: ["C", "N"], voltage: "127/220V", frequency: "60Hz", needsAdapterFromPoland: false, note: "Type C fits Type N sockets; check local voltage (127V vs 220V)." },
  AR: { types: ["C", "I"], voltage: "220V", frequency: "50Hz", needsAdapterFromPoland: true, note: "Bring a Type I adapter for newer sockets." },
  CL: { types: ["C", "L"], voltage: "220V", frequency: "50Hz", needsAdapterFromPoland: false, note: "Two-pin Polish Type C fits directly." },
  PE: { types: ["A", "B", "C"], voltage: "220V", frequency: "60Hz", needsAdapterFromPoland: true, note: "Many outlets are Type A/B; bring a universal adapter." },
  CO: { types: ["A", "B"], voltage: "110V", frequency: "60Hz", needsAdapterFromPoland: true, note: "US-style flat pins (Type A/B)." },
};

export function getPlugInfo(countryCode?: string): PlugInfo {
  const code = (countryCode || "").toUpperCase();
  if (PLUG_MAP[code]) return PLUG_MAP[code];
  return {
    types: ["Universal"],
    voltage: "110-240V",
    frequency: "50/60Hz",
    needsAdapterFromPoland: true,
    note: "Bring a universal travel adapter to stay safe with local outlets.",
  };
}
