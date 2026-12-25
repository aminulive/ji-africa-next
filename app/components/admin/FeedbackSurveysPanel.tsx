"use client";

import { useState, useEffect, useCallback } from 'react';
import {
  Download,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Loader2,
  MessageCircle,
  ExternalLink,
} from 'lucide-react';
import { REFERRAL_SOURCES, SOCIAL_SUBSOURCES } from '../FeedbackWidget';

interface FeedbackSurveysPanelProps {
  apiUrl: string;
  getAuthHeaders: () => Record<string, string>;
  onNotify: (msg: string) => void;
}

interface FeedbackSummary {
  total: number;
  newCount: number;
  reviewedCount: number;
  resolvedCount: number;
  socialTotal: number;
  last7Days: number;
  avgRating: number | null;
}

interface SourceStat {
  source: string;
  count: number;
  pct: number;
}

interface SocialSubStat {
  subsource: string;
  count: number;
  pct: number;
}

export default function FeedbackSurveysPanel({
  apiUrl,
  getAuthHeaders,
  onNotify,
}: FeedbackSurveysPanelProps) {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<any[]>([]);
  const [summary, setSummary] = useState<FeedbackSummary>({
    total: 0,
    newCount: 0,
    reviewedCount: 0,
    resolvedCount: 0,
    socialTotal: 0,
    last7Days: 0,
    avgRating: null,
  });
  const [sourceBreakdown, setSourceBreakdown] = useState<SourceStat[]>([]);
  const [socialSubBreakdown, setSocialSubBreakdown] = useState<SocialSubStat[]>([]);

  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [subsourceFilter, setSubsourceFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [ratingFilter, setRatingFilter] = useState('all');
  const [exporting, setExporting] = useState(false);

  const handleSourceFilterChange = (nextSource: string) => {
    setSourceFilter(nextSource);
    if (nextSource !== 'all' && nextSource !== 'Social Media') {
      setSubsourceFilter('all');
    }
  };

  const loadFeedback = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (sourceFilter !== 'all') params.set('source', sourceFilter);
      if (subsourceFilter !== 'all') params.set('subsource', subsourceFilter);
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (ratingFilter !== 'all') params.set('rating', ratingFilter);
      if (search.trim()) params.set('search', search.trim());

      const res = await fetch(`${apiUrl}/feedback/admin?${params.toString()}`, {
        headers: getAuthHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSummary(
          data.summary || {
            total: 0,
            newCount: 0,
            reviewedCount: 0,
            resolvedCount: 0,
            socialTotal: 0,
            last7Days: 0,
            avgRating: null,
          }
        );
        setSourceBreakdown(data.sourceBreakdown || []);
        setSocialSubBreakdown(data.socialSubBreakdown || []);
        setItems(data.items || []);
      } else {
        onNotify(data.error || 'Could not load feedback surveys');
      }
    } catch {
      onNotify('Network error loading feedback surveys');
    } finally {
      setLoading(false);
    }
  }, [
    apiUrl,
    getAuthHeaders,
    onNotify,
    sourceFilter,
    subsourceFilter,
    statusFilter,
    ratingFilter,
    search,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadFeedback();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadFeedback]);

  const handleStatusChange = async (id: number, status: string) => {
    try {
      const res = await fetch(`${apiUrl}/feedback/admin/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        onNotify(`Marked feedback #${id} as ${status}`);
        loadFeedback();
      } else {
        const d = await res.json().catch(() => ({}));
        onNotify(d.error || 'Failed to update status');
      }
    } catch {
      onNotify('Network error updating status');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm(`Permanently delete feedback entry #${id}?`)) return;
    try {
      const res = await fetch(`${apiUrl}/feedback/admin/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        onNotify(`Deleted feedback #${id}`);
        loadFeedback();
      } else {
        const d = await res.json().catch(() => ({}));
        onNotify(d.error || 'Failed to delete entry');
      }
    } catch {
      onNotify('Network error deleting entry');
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const res = await fetch(`${apiUrl}/feedback/admin/export-csv`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) {
        onNotify('Failed to export feedback CSV');
        return;
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ji_africa_feedback_surveys.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      onNotify('Feedback CSV downloaded!');
    } catch {
      onNotify('Network error exporting CSV');
    } finally {
      setExporting(false);
    }
  };

  const topSource = sourceBreakdown[0];
  const hasChannelFilter = sourceFilter !== 'all' || subsourceFilter !== 'all';

  return (
    <div className="space-y-6">
      {/* Header & KPI Cards */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-black text-gray-900 dark:text-zinc-100 text-base flex items-center gap-2">
              <MessageCircle className="w-5 h-5 text-brand-orange" />
              User Feedback &amp; Discovery Surveys
            </h2>
            <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">
              Track how users discovered ji.africa (including Social Media platforms), review ratings &amp; comments, and export results as CSV.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadFeedback}
              className="px-3.5 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-gray-800 dark:text-zinc-200 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              disabled={exporting || summary.total === 0}
              onClick={handleExportCsv}
              className="px-4 py-2 bg-gray-900 hover:bg-gray-800 text-white rounded-xl text-xs font-black flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-brand-orange" />
              {exporting ? 'Exporting...' : 'Export CSV'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="p-3.5 rounded-xl bg-orange-50/70 dark:bg-orange-950/30 border border-orange-100 dark:border-orange-900/50">
            <p className="text-[10px] font-bold uppercase text-gray-500 dark:text-zinc-400">
              Total Surveys
            </p>
            <p className="text-2xl font-black text-brand-orange mt-1">{summary.total}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50">
            <p className="text-[10px] font-bold uppercase text-gray-500 dark:text-zinc-400">
              New / Unread
            </p>
            <p className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1">
              {summary.newCount}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/50">
            <p className="text-[10px] font-bold uppercase text-gray-500 dark:text-zinc-400">
              Avg Rating
            </p>
            <p className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1 flex items-center gap-1">
              {summary.avgRating !== null ? summary.avgRating.toFixed(1) : '—'}
              {summary.avgRating !== null && (
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              )}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/50">
            <p className="text-[10px] font-bold uppercase text-gray-500 dark:text-zinc-400">
              Last 7 Days
            </p>
            <p className="text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-1">
              {summary.last7Days}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-zinc-800/70 border border-gray-200 dark:border-zinc-700 col-span-2 sm:col-span-1">
            <p className="text-[10px] font-bold uppercase text-gray-500 dark:text-zinc-400">
              Top Channel
            </p>
            <p className="text-sm font-black text-gray-900 dark:text-zinc-100 mt-1.5 truncate">
              {topSource ? `${topSource.source} (${topSource.pct}%)` : '—'}
            </p>
          </div>
        </div>
      </div>

      {/* Discovery Channel & Social Media Sub-Channel Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-gray-900 dark:text-zinc-100 text-sm">
                How Users Found ji.africa
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-zinc-400">
                Click a channel to filter entries below.
              </p>
            </div>
            {hasChannelFilter && (
              <button
                type="button"
                onClick={() => {
                  setSourceFilter('all');
                  setSubsourceFilter('all');
                }}
                className="text-xs font-bold text-brand-orange hover:underline cursor-pointer"
              >
                Clear filter
              </button>
            )}
          </div>

          {sourceBreakdown.length === 0 ? (
            <p className="text-xs text-gray-500 py-2">
              No discovery responses collected yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {sourceBreakdown.map((row) => {
                const isSelected = sourceFilter === row.source;
                return (
                  <button
                    key={row.source}
                    type="button"
                    onClick={() =>
                      handleSourceFilterChange(isSelected ? 'all' : row.source)
                    }
                    className={`w-full text-left p-2 rounded-xl border transition cursor-pointer ${
                      isSelected
                        ? 'border-brand-orange bg-orange-50/60 dark:bg-orange-950/30'
                        : 'border-transparent hover:bg-gray-50 dark:hover:bg-zinc-800/60'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-gray-800 dark:text-zinc-200 truncate pr-2">
                        {row.source}
                      </span>
                      <span className="font-black text-gray-700 dark:text-zinc-300 shrink-0">
                        {row.count} ({row.pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-brand-orange rounded-full transition-all"
                        style={{ width: `${Math.max(row.pct, 3)}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-5 shadow-sm space-y-3">
          <div>
            <h3 className="font-bold text-gray-900 dark:text-zinc-100 text-sm">
              Social Media Breakdown
            </h3>
            <p className="text-[11px] text-gray-500 dark:text-zinc-400">
              {summary.socialTotal > 0
                ? `${summary.socialTotal} Social Media response${summary.socialTotal === 1 ? '' : 's'} — click a platform to filter.`
                : 'Share of YouTube, TikTok, WhatsApp, and Others.'}
            </p>
          </div>

          {socialSubBreakdown.length === 0 ? (
            <p className="text-xs text-gray-500 py-2">
              No Social Media responses collected yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {socialSubBreakdown.map((row) => {
                const isSelected =
                  sourceFilter === 'Social Media' && subsourceFilter === row.subsource;
                return (
                  <button
                    key={row.subsource}
                    type="button"
                    onClick={() => {
                      if (isSelected) {
                        setSubsourceFilter('all');
                      } else {
                        setSourceFilter('Social Media');
                        setSubsourceFilter(row.subsource);
                      }
                    }}
                    className={`w-full text-left p-2 rounded-xl border transition cursor-pointer ${
                      isSelected
                        ? 'border-brand-orange bg-orange-50/60 dark:bg-orange-950/30'
                        : 'border-transparent hover:bg-gray-50 dark:hover:bg-zinc-800/60'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-gray-800 dark:text-zinc-200 truncate pr-2">
                        {row.subsource}
                      </span>
                      <span className="font-black text-gray-700 dark:text-zinc-300 shrink-0">
                        {row.count} ({row.pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gray-900 dark:bg-zinc-200 rounded-full transition-all"
                        style={{ width: `${Math.max(row.pct, 3)}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Filters & Tabular Submissions */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-100 dark:border-zinc-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search message, name, email, or platform..."
              className="w-full pl-9 pr-3 py-2 border border-gray-200 dark:border-zinc-700 rounded-xl text-xs bg-white dark:bg-zinc-800 outline-none focus:border-brand-orange"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sourceFilter}
              onChange={(e) => handleSourceFilterChange(e.target.value)}
              aria-label="Filter by discovery source"
              className="px-3 py-2 border border-gray-200 dark:border-zinc-700 rounded-xl text-xs font-semibold bg-white dark:bg-zinc-800 outline-none focus:border-brand-orange"
            >
              <option value="all">All Sources</option>
              {REFERRAL_SOURCES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            {(sourceFilter === 'all' || sourceFilter === 'Social Media') && (
              <select
                value={subsourceFilter}
                onChange={(e) => {
                  const val = e.target.value;
                  setSubsourceFilter(val);
                  if (val !== 'all') setSourceFilter('Social Media');
                }}
                aria-label="Filter by social media platform"
                className="px-3 py-2 border border-gray-200 dark:border-zinc-700 rounded-xl text-xs font-semibold bg-white dark:bg-zinc-800 outline-none focus:border-brand-orange"
              >
                <option value="all">All Social Platforms</option>
                {SOCIAL_SUBSOURCES.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            )}

            <select
              value={ratingFilter}
              onChange={(e) => setRatingFilter(e.target.value)}
              aria-label="Filter by rating"
              className="px-3 py-2 border border-gray-200 dark:border-zinc-700 rounded-xl text-xs font-semibold bg-white dark:bg-zinc-800 outline-none focus:border-brand-orange"
            >
              <option value="all">All Ratings</option>
              {[5, 4, 3, 2, 1].map((r) => (
                <option key={r} value={String(r)}>
                  {r} Star{r === 1 ? '' : 's'}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
              className="px-3 py-2 border border-gray-200 dark:border-zinc-700 rounded-xl text-xs font-semibold bg-white dark:bg-zinc-800 outline-none focus:border-brand-orange"
            >
              <option value="all">All Statuses</option>
              <option value="new">New</option>
              <option value="reviewed">Reviewed</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-12 flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-brand-orange" />
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center text-xs text-gray-500 dark:text-zinc-400">
            No feedback survey entries match your current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[940px]">
              <thead>
                <tr className="bg-gray-50 dark:bg-zinc-800/80 border-b border-gray-200 dark:border-zinc-700 text-[11px] font-black text-gray-500 dark:text-zinc-400 uppercase tracking-wide">
                  <th className="py-3 px-4 whitespace-nowrap">Date</th>
                  <th className="py-3 px-4">User / Contact</th>
                  <th className="py-3 px-4">How They Found Us</th>
                  <th className="py-3 px-4">Topic &amp; Rating</th>
                  <th className="py-3 px-4 min-w-[260px]">Feedback Message</th>
                  <th className="py-3 px-4 whitespace-nowrap">Page</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-zinc-800 text-xs">
                {items.map((item) => {
                  const displayName = item.name || item.account_name || 'Guest Visitor';
                  const displayEmail = item.email || item.account_email || '';
                  return (
                    <tr
                      key={item.id}
                      className="align-top hover:bg-gray-50/70 dark:hover:bg-zinc-800/40 transition"
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap text-gray-600 dark:text-zinc-400">
                        <div className="font-semibold text-gray-800 dark:text-zinc-200">
                          {new Date(item.created_at).toLocaleDateString('en-GB')}
                        </div>
                        <div className="text-[10px] text-gray-400">
                          {new Date(item.created_at).toLocaleTimeString('en-GB', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-gray-900 dark:text-zinc-100">
                          {displayName}
                        </div>
                        {displayEmail && (
                          <div className="text-[11px] text-gray-500 dark:text-zinc-400 break-all">
                            {displayEmail}
                          </div>
                        )}
                        <span
                          className={`inline-block mt-1 px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                            item.user_id
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-gray-100 text-gray-600 dark:bg-zinc-800 dark:text-zinc-400'
                          }`}
                        >
                          {item.user_id ? 'Registered' : 'Guest'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="inline-block px-2.5 py-1 rounded-full bg-orange-50 dark:bg-orange-950/50 border border-orange-200/80 dark:border-orange-900 text-brand-orange font-bold text-[11px]">
                          {item.referral_source}
                        </span>
                        {item.referral_subsource && (
                          <div className="mt-1">
                            <span className="inline-block px-2 py-0.5 rounded-md bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-zinc-200 font-bold text-[10px]">
                              {item.referral_subsource}
                            </span>
                          </div>
                        )}
                        {item.referral_other && (
                          <p className="text-[11px] italic text-gray-500 dark:text-zinc-400 mt-1">
                            &ldquo;{item.referral_other}&rdquo;
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-semibold text-gray-800 dark:text-zinc-200">
                          {item.category}
                        </div>
                        {item.rating ? (
                          <div className="flex items-center gap-0.5 mt-1">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`w-3.5 h-3.5 ${
                                  s <= Number(item.rating)
                                    ? 'text-amber-400 fill-amber-400'
                                    : 'text-gray-200 dark:text-zinc-700'
                                }`}
                              />
                            ))}
                          </div>
                        ) : (
                          <span className="text-[11px] text-gray-400">No rating</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-gray-700 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap break-words max-w-md">
                        {item.message || (
                          <span className="italic text-gray-400">(Rating &amp; source only)</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {item.page_path ? (
                          <a
                            href={item.page_path}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-gray-600 dark:text-zinc-400 hover:text-brand-orange max-w-[140px]"
                            title={item.page_path}
                          >
                            <span className="truncate">{item.page_path}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <select
                          value={item.status || 'new'}
                          onChange={(e) => handleStatusChange(item.id, e.target.value)}
                          aria-label={`Status for feedback #${item.id}`}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-black uppercase outline-none cursor-pointer ${
                            item.status === 'resolved'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-900 dark:text-emerald-300'
                              : item.status === 'reviewed'
                              ? 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/50 dark:border-amber-900 dark:text-amber-300'
                              : 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-950/50 dark:border-blue-900 dark:text-blue-300'
                          }`}
                        >
                          <option value="new">New</option>
                          <option value="reviewed">Reviewed</option>
                          <option value="resolved">Resolved</option>
                        </select>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          aria-label={`Delete feedback #${item.id}`}
                          className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 dark:bg-red-950/50 dark:hover:bg-red-900/60 text-red-600 dark:text-red-400 transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}