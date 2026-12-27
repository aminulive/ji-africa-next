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

export function recordSearchBehavior(signal: {
  query?: string;
  categoryId?: number | string | null;
  categoryName?: string;
  subcategory?: string;
  brand?: string;
  location?: string;
}) {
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
      window.dispatchEvent(new Event("ji_behavior_updated"));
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
