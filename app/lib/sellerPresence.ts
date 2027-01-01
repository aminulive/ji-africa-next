export interface SellerEngagementMetrics {
  sellerId?: number;
  lastActiveAt?: string | null;
  isOnline?: boolean;
  memberSince?: string | null;
  avgResponseMinutes?: number | null;
  responseTimeLabel?: string | null;
  responseRatePct?: number | null;
  totalThreads?: number;
  repliedThreads?: number;
  responseSamples?: number;
  activeListings?: number;
  totalListings?: number;
  totalViews?: number;
  totalSaves?: number;
  completedTrustOrders?: number;
}

export interface SellerPresenceDisplay {
  isOnline: boolean;
  label: string;
  shortLabel: string;
}

export function formatSellerPresence(lastActiveAt?: string | null): SellerPresenceDisplay {
  if (!lastActiveAt) {
    return { isOnline: false, label: "Offline", shortLabel: "Offline" };
  }
  const ts = Date.parse(lastActiveAt);
  if (!Number.isFinite(ts)) {
    return { isOnline: false, label: "Offline", shortLabel: "Offline" };
  }

  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  const diffMins = Math.floor(diffSec / 60);

  if (diffMins < 5) {
    return { isOnline: true, label: "Online now", shortLabel: "Online" };
  }
  if (diffMins < 60) {
    const unit = diffMins === 1 ? "min" : "mins";
    return {
      isOnline: false,
      label: `Active ${diffMins} ${unit} ago`,
      shortLabel: `${diffMins}m ago`,
    };
  }

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) {
    const unit = diffHours === 1 ? "hr" : "hrs";
    return {
      isOnline: false,
      label: `Active ${diffHours} ${unit} ago`,
      shortLabel: `${diffHours}h ago`,
    };
  }

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) {
    return { isOnline: false, label: "Active yesterday", shortLabel: "Yesterday" };
  }
  if (diffDays < 30) {
    return {
      isOnline: false,
      label: `Active ${diffDays} days ago`,
      shortLabel: `${diffDays}d ago`,
    };
  }

  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) {
    const unit = diffMonths === 1 ? "month" : "months";
    return {
      isOnline: false,
      label: `Active ${diffMonths} ${unit} ago`,
      shortLabel: `${diffMonths}mo ago`,
    };
  }

  const formatted = new Date(ts).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return {
    isOnline: false,
    label: `Last active ${formatted}`,
    shortLabel: formatted,
  };
}

export function formatAvgResponseTime(avgMinutes?: number | null): string | null {
  if (avgMinutes === null || avgMinutes === undefined || !Number.isFinite(Number(avgMinutes))) {
    return null;
  }
  const mins = Math.max(1, Math.round(Number(avgMinutes)));
  if (mins <= 5) return "Replies in <5 mins";
  if (mins < 60) return `Replies in ~${mins} mins`;
  const hrs = Math.round(mins / 60);
  if (hrs === 1) return "Replies in ~1 hr";
  if (hrs < 24) return `Replies in ~${hrs} hrs`;
  const days = Math.round(hrs / 24);
  if (days === 1) return "Replies within a day";
  return `Replies in ~${days} days`;
}
