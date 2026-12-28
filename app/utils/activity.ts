export function formatLastSeen(ts?: string | Date | null): {
  label: string;
  isOnline: boolean;
} {
  if (!ts) return { label: "Active recently", isOnline: true };
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return { label: "Active recently", isOnline: true };

  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 15) return { label: "Active now", isOnline: true };
  if (mins < 60) return { label: `Active ${mins}m ago`, isOnline: true };

  const hours = Math.floor(mins / 60);
  if (hours < 24) return { label: `Active ${hours}h ago`, isOnline: true };

  const days = Math.floor(hours / 24);
  if (days === 1) return { label: "Active yesterday", isOnline: false };
  if (days < 30) return { label: `Active ${days}d ago`, isOnline: false };
  return { label: "Active this month", isOnline: false };
}

export interface SearchBehaviorEntry {
  term: string;
  ts: number;
  count: number;
}

export interface CategoryBehaviorEntry {
  id: number;
  name?: string;
  ts: number;
  count: number;
}

export interface UserSearchBehavior {
  queries: SearchBehaviorEntry[];
  categories: CategoryBehaviorEntry[];
  subcategories: SearchBehaviorEntry[];
  brands: SearchBehaviorEntry[];
  location?: string;
}

const BEHAVIOR_STORAGE_KEY = "ji_search_behavior";

const EMPTY_BEHAVIOR: UserSearchBehavior = {
  queries: [],
  categories: [],
  subcategories: [],
  brands: [],
  location: "",
};

export function getUserSearchBehavior(): UserSearchBehavior {
  if (typeof window === "undefined") return { ...EMPTY_BEHAVIOR };
  try {
    const raw = localStorage.getItem(BEHAVIOR_STORAGE_KEY);
    if (!raw) return { ...EMPTY_BEHAVIOR };
    const parsed = JSON.parse(raw);
    return {
      queries: Array.isArray(parsed?.queries) ? parsed.queries : [],
      categories: Array.isArray(parsed?.categories) ? parsed.categories : [],
      subcategories: Array.isArray(parsed?.subcategories) ? parsed.subcategories : [],
      brands: Array.isArray(parsed?.brands) ? parsed.brands : [],
      location: typeof parsed?.location === "string" ? parsed.location : "",
    };
  } catch {
    return { ...EMPTY_BEHAVIOR };
  }
}

export function hasUserSearchBehavior(behavior?: UserSearchBehavior): boolean {
  const b = behavior || getUserSearchBehavior();
  return (
    b.queries.length > 0 ||
    b.subcategories.length > 0 ||
    b.brands.length > 0 ||
    b.categories.length > 0
  );
}

function upsertTerm(
  list: SearchBehaviorEntry[],
  rawTerm: string,
  maxItems: number
): SearchBehaviorEntry[] {
  const term = rawTerm.trim();
  if (term.length < 2) return list;
  const low = term.toLowerCase();
  const existing = list.find((item) => item.term.toLowerCase() === low);
  const filtered = list.filter((item) => item.term.toLowerCase() !== low);
  return [
    { term, ts: Date.now(), count: (existing?.count || 0) + 1 },
    ...filtered,
  ].slice(0, maxItems);
}

export function recordSearchBehavior(
  signal: {
    query?: string;
    categoryId?: number | string | null;
    categoryName?: string;
    subcategory?: string;
    brand?: string;
    location?: string;
  },
  options?: { silent?: boolean }
) {
  if (typeof window === "undefined") return;
  try {
    const current = getUserSearchBehavior();
    let changed = false;

    if (signal.query && signal.query.trim().length >= 2) {
      current.queries = upsertTerm(current.queries, signal.query, 10);
      changed = true;
    }

    if (signal.categoryId && !Number.isNaN(Number(signal.categoryId))) {
      const catId = Number(signal.categoryId);
      if (catId > 0) {
        const existing = current.categories.find((c) => c.id === catId);
        const filtered = current.categories.filter((c) => c.id !== catId);
        current.categories = [
          {
            id: catId,
            name: signal.categoryName || existing?.name,
            ts: Date.now(),
            count: (existing?.count || 0) + 1,
          },
          ...filtered,
        ].slice(0, 6);
        changed = true;
      }
    }

    if (signal.subcategory && signal.subcategory.trim().length >= 2) {
      current.subcategories = upsertTerm(current.subcategories, signal.subcategory, 8);
      changed = true;
    }

    if (signal.brand && signal.brand.trim().length >= 2 && signal.brand.toLowerCase() !== "all") {
      current.brands = upsertTerm(current.brands, signal.brand, 8);
      changed = true;
    }

    if (
      signal.location &&
      signal.location.trim() &&
      signal.location.trim().toLowerCase() !== "all nigeria"
    ) {
      current.location = signal.location.trim();
      changed = true;
    }

    if (changed) {
      localStorage.setItem(BEHAVIOR_STORAGE_KEY, JSON.stringify(current));
      if (!options?.silent) {
        window.dispatchEvent(new Event("ji_behavior_updated"));
      }
    }
  } catch {}
}

export function clearUserSearchBehavior() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(BEHAVIOR_STORAGE_KEY);
    window.dispatchEvent(new Event("ji_behavior_updated"));
  } catch {}
}

const USER_LOCATION_STORAGE_KEY = "ji_user_location";
const GEO_STATE_SESSION_KEY = "ji_geo_state";
const GEO_FETCHED_SESSION_KEY = "ji_geo_fetched";

export function getSavedUserLocation(): string {
  if (typeof window === "undefined") return "";
  try {
    const raw = (localStorage.getItem(USER_LOCATION_STORAGE_KEY) || "").trim();
    if (!raw || raw.toLowerCase() === "all nigeria") return "";
    return raw;
  } catch {
    return "";
  }
}

export function saveUserLocation(label: string): void {
  if (typeof window === "undefined") return;
  try {
    const clean = (label || "").trim();
    if (!clean || clean.toLowerCase() === "all nigeria") {
      localStorage.removeItem(USER_LOCATION_STORAGE_KEY);
    } else {
      localStorage.setItem(USER_LOCATION_STORAGE_KEY, clean);
    }
    window.dispatchEvent(new Event("ji_location_updated"));
  } catch {}
}

function getProfileLocation(): string {
  if (typeof window === "undefined") return "";
  try {
    const raw = localStorage.getItem("ji_user");
    if (!raw) return "";
    const parsed = JSON.parse(raw) as { shop_address?: unknown };
    const addr =
      typeof parsed?.shop_address === "string" ? parsed.shop_address.trim() : "";
    if (!addr || addr.toLowerCase() === "all nigeria" || addr.toLowerCase() === "nigeria") {
      return "";
    }
    return addr;
  } catch {
    return "";
  }
}

let inFlightGeoPromise: Promise<string> | null = null;

async function fetchEdgeGeoState(): Promise<string> {
  if (inFlightGeoPromise) return inFlightGeoPromise;
  inFlightGeoPromise = (async () => {
    try {
      const res = await fetch("/api/geo", {
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const data = (await res.json()) as { state?: string | null };
        const state = typeof data?.state === "string" ? data.state.trim() : "";
        if (state) {
          sessionStorage.setItem(GEO_STATE_SESSION_KEY, state);
          return state;
        }
      }
    } catch {}
    return "";
  })().finally(() => {
    inFlightGeoPromise = null;
  });
  return inFlightGeoPromise;
}

export async function resolveUserLocation(): Promise<{
  label: string;
  source: "saved" | "profile" | "geo" | "none";
}> {
  if (typeof window === "undefined") {
    return { label: "", source: "none" };
  }

  const saved = getSavedUserLocation();
  if (saved) {
    return { label: saved, source: "saved" };
  }

  const profileLoc = getProfileLocation();
  if (profileLoc) {
    return { label: profileLoc, source: "profile" };
  }

  try {
    const cachedGeo = (sessionStorage.getItem(GEO_STATE_SESSION_KEY) || "").trim();
    if (cachedGeo) {
      return { label: cachedGeo, source: "geo" };
    }
    if (inFlightGeoPromise) {
      const state = await inFlightGeoPromise;
      return state ? { label: state, source: "geo" } : { label: "", source: "none" };
    }
    if (sessionStorage.getItem(GEO_FETCHED_SESSION_KEY) === "1") {
      return { label: "", source: "none" };
    }

    sessionStorage.setItem(GEO_FETCHED_SESSION_KEY, "1");
    const state = await fetchEdgeGeoState();
    if (state) {
      return { label: state, source: "geo" };
    }
  } catch {}

  return { label: "", source: "none" };
}
