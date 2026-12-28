import { NextRequest, NextResponse } from "next/server";

const NG_STATE_CODES: Record<string, string> = {
  AB: "Abia",
  AD: "Adamawa",
  AK: "Akwa Ibom",
  AN: "Anambra",
  BA: "Bauchi",
  BY: "Bayelsa",
  BE: "Benue",
  BO: "Borno",
  CR: "Cross River",
  DE: "Delta",
  EB: "Ebonyi",
  ED: "Edo",
  EK: "Ekiti",
  EN: "Enugu",
  FC: "Abuja (FCT)",
  GO: "Gombe",
  IM: "Imo",
  JI: "Jigawa",
  KD: "Kaduna",
  KN: "Kano",
  KT: "Katsina",
  KE: "Kebbi",
  KO: "Kogi",
  KW: "Kwara",
  LA: "Lagos",
  NA: "Nasarawa",
  NI: "Niger",
  OG: "Ogun",
  ON: "Ondo",
  OS: "Osun",
  OY: "Oyo",
  PL: "Plateau",
  RI: "Rivers",
  SO: "Sokoto",
  TA: "Taraba",
  YO: "Yobe",
  ZA: "Zamfara",
};

const CITY_TO_STATE: Array<{ match: string; state: string }> = [
  { match: "lagos", state: "Lagos" },
  { match: "ikeja", state: "Lagos" },
  { match: "lekki", state: "Lagos" },
  { match: "abuja", state: "Abuja (FCT)" },
  { match: "garki", state: "Abuja (FCT)" },
  { match: "wuse", state: "Abuja (FCT)" },
  { match: "kano", state: "Kano" },
  { match: "kaduna", state: "Kaduna" },
  { match: "zaria", state: "Kaduna" },
  { match: "port harcourt", state: "Rivers" },
  { match: "ibadan", state: "Oyo" },
  { match: "benin", state: "Edo" },
  { match: "enugu", state: "Enugu" },
  { match: "aba", state: "Abia" },
  { match: "umuahia", state: "Abia" },
  { match: "onitsha", state: "Anambra" },
  { match: "awka", state: "Anambra" },
  { match: "warri", state: "Delta" },
  { match: "asaba", state: "Delta" },
  { match: "jos", state: "Plateau" },
  { match: "ilorin", state: "Kwara" },
  { match: "abeokuta", state: "Ogun" },
  { match: "uyo", state: "Akwa Ibom" },
  { match: "calabar", state: "Cross River" },
  { match: "owerri", state: "Imo" },
  { match: "maiduguri", state: "Borno" },
  { match: "sokoto", state: "Sokoto" },
  { match: "akure", state: "Ondo" },
  { match: "osogbo", state: "Osun" },
  { match: "makurdi", state: "Benue" },
  { match: "lokoja", state: "Kogi" },
  { match: "minna", state: "Niger" },
  { match: "bauchi", state: "Bauchi" },
  { match: "gombe", state: "Gombe" },
  { match: "yola", state: "Adamawa" },
  { match: "katsina", state: "Katsina" },
  { match: "ado ekiti", state: "Ekiti" },
  { match: "abakaliki", state: "Ebonyi" },
  { match: "yenagoa", state: "Bayelsa" },
  { match: "lafia", state: "Nasarawa" },
  { match: "jalingo", state: "Taraba" },
  { match: "dutse", state: "Jigawa" },
  { match: "birnin kebbi", state: "Kebbi" },
  { match: "gusau", state: "Zamfara" },
  { match: "damaturu", state: "Yobe" },
];

export const runtime = "edge";

function decodeHeaderValue(raw: string | null): string {
  if (!raw) return "";
  try {
    return decodeURIComponent(raw).trim();
  } catch {
    return raw.trim();
  }
}

export async function GET(req: NextRequest) {
  const country = (req.headers.get("x-vercel-ip-country") || "").toUpperCase();
  const regionCode = (
    req.headers.get("x-vercel-ip-country-region") || ""
  )
    .toUpperCase()
    .replace(/^NG-/, "");
  const city = decodeHeaderValue(req.headers.get("x-vercel-ip-city"));

  let state = "";

  if (country === "NG" && regionCode && NG_STATE_CODES[regionCode]) {
    state = NG_STATE_CODES[regionCode];
  }

  if (!state && city) {
    const lowCity = city.toLowerCase();
    const matched = CITY_TO_STATE.find((entry) => lowCity.includes(entry.match));
    if (matched) {
      state = matched.state;
    }
  }

  return NextResponse.json(
    {
      country: country || null,
      state: state || null,
      city: city || null,
      detected: Boolean(state),
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
