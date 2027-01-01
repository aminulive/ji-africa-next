// Shared client-side mirror of backend/utils/priceGuard.js
// Guards against ₦1 / ₦2 / ₦105 bait-pricing in listing creation and "Lowest Price" sorting.

const ACCESSORY_OR_PART_RE =
  /\b(part|parts|accessor|cable|charger|case|cover|pouch|guard|protector|adapter|earpiece|earphone|battery|bulb|screw|bumper|trim|grill|grille|mirror|wiper|filter|plug|pad|belt|hose|lamp|lens|strap|ribbon|cap|hat|sock|scarf|hijab|wholesale|bulk|sample|repair|service|rental|rent|hire)\b/i;

const VEHICLE_HIGH_VALUE_RE =
  /\b(car|cars|suv|sedan|truck|bus|buses|van|pickup|jeep|toyota|honda|mercedes|benz|lexus|ford|bmw|audi|nissan|hyundai|kia|peugeot|volkswagen|camry|corolla|accord|cr-v|hr-v|rx350)\b/i;

const MOTO_RE = /\b(motorcycle|motorbike|bike|tricycle|keke|scooter|bajaj|tvs|jincheng)\b/i;

const ELECTRONICS_DEVICE_RE =
  /\b(laptop|macbook|computer|desktop|monitor|television|tv|fridge|refrigerator|freezer|washer|washing machine|air conditioner|ac|generator|inverter|solar|playstation|ps4|ps5|xbox|camera|drone|printer|projector|speaker)\b/i;

const PHONE_DEVICE_RE =
  /\b(iphone|samsung|galaxy|pixel|redmi|xiaomi|tecno|infinix|itel|oppo|vivo|oneplus|huawei|nokia|ipad|tablet|smartphone|phone)\b/i;

export const GLOBAL_MIN_PRICE_NGN = 500;

export function getMinimumAdPrice(input: {
  categoryName?: string | null;
  subcategory?: string | null;
  subSubcategory?: string | null;
  title?: string | null;
}): { minPrice: number; reasonLabel: string } {
  const catLow = String(input.categoryName || "").toLowerCase();
  const subLow = `${String(input.subcategory || "")} ${String(input.subSubcategory || "")}`.toLowerCase();
  const titleLow = String(input.title || "").toLowerCase();
  const combined = `${catLow} ${subLow} ${titleLow}`;

  const isPartOrAccessory =
    ACCESSORY_OR_PART_RE.test(subLow) || ACCESSORY_OR_PART_RE.test(titleLow);

  if (catLow.includes("vehicle")) {
    if (isPartOrAccessory) {
      return { minPrice: 1000, reasonLabel: "Vehicle Parts & Accessories" };
    }
    if (MOTO_RE.test(combined)) {
      return { minPrice: 50000, reasonLabel: "Motorcycles & Tricycles" };
    }
    return { minPrice: 250000, reasonLabel: "Vehicles" };
  }

  if (catLow.includes("property") || catLow.includes("real estate")) {
    if (/\b(short\s*let|daily|hotel|hostel|bed\s*space)\b/i.test(combined)) {
      return { minPrice: 5000, reasonLabel: "Short-Let & Accommodation" };
    }
    return { minPrice: 20000, reasonLabel: "Property" };
  }

  if (catLow.includes("phone") || catLow.includes("tablet")) {
    if (isPartOrAccessory) {
      return { minPrice: GLOBAL_MIN_PRICE_NGN, reasonLabel: "Phone Accessories" };
    }
    return { minPrice: 5000, reasonLabel: "Phones & Tablets" };
  }

  if (catLow.includes("electronic")) {
    if (isPartOrAccessory) {
      return { minPrice: GLOBAL_MIN_PRICE_NGN, reasonLabel: "Electronics Accessories" };
    }
    return { minPrice: 5000, reasonLabel: "Electronics" };
  }

  if (
    catLow.includes("commercial") ||
    catLow.includes("furniture") ||
    catLow.includes("appliance")
  ) {
    if (isPartOrAccessory) {
      return { minPrice: GLOBAL_MIN_PRICE_NGN, reasonLabel: "Home & Equipment Accessories" };
    }
    return { minPrice: 2000, reasonLabel: input.categoryName || "Home & Equipment" };
  }

  if (!isPartOrAccessory) {
    if (VEHICLE_HIGH_VALUE_RE.test(titleLow)) {
      return { minPrice: 250000, reasonLabel: "Vehicles" };
    }
    if (ELECTRONICS_DEVICE_RE.test(titleLow)) {
      return { minPrice: 5000, reasonLabel: "Electronics" };
    }
    if (PHONE_DEVICE_RE.test(titleLow)) {
      return { minPrice: 5000, reasonLabel: "Phones & Tablets" };
    }
  }

  return {
    minPrice: GLOBAL_MIN_PRICE_NGN,
    reasonLabel: input.categoryName || "Listings",
  };
}

export function isSuspectedBaitPrice(ad: {
  price?: number | string | null;
  category_name?: string | null;
  subcategory?: string | null;
  sub_subcategory?: string | null;
  title?: string | null;
}): boolean {
  if (!ad) return false;
  const num = Number(ad.price);
  if (!Number.isFinite(num) || num <= 0) return true;
  if (num < GLOBAL_MIN_PRICE_NGN) return true;
  const { minPrice } = getMinimumAdPrice({
    categoryName: ad.category_name,
    subcategory: ad.subcategory,
    subSubcategory: ad.sub_subcategory,
    title: ad.title,
  });
  return num < minPrice;
}

export function compareLowestPriceSafe(
  a: {
    price?: number | string | null;
    category_name?: string | null;
    subcategory?: string | null;
    sub_subcategory?: string | null;
    title?: string | null;
  },
  b: {
    price?: number | string | null;
    category_name?: string | null;
    subcategory?: string | null;
    sub_subcategory?: string | null;
    title?: string | null;
  }
): number {
  const baitA = isSuspectedBaitPrice(a);
  const baitB = isSuspectedBaitPrice(b);
  if (baitA !== baitB) return baitA ? 1 : -1;
  return (Number(a.price) || 0) - (Number(b.price) || 0);
}
