"use client";

import { useCallback, useEffect, useState } from "react";
import { Shield, Search, RefreshCw, Loader2, Clock } from "lucide-react";
import { getRoleBadgeMeta } from "../../lib/adminRbac";

interface AuditLogRow {
  id: number;
  admin_id: number;
  admin_email?: string | null;
  admin_name?: string | null;
  admin_role: string;
  admin_tier: number;
  action: string;
  target_type?: string | null;
  target_id?: string | null;
  summary: string;
  ip_address?: string | null;
  created_at: string;
}

interface AuditLogPanelProps {
  apiUrl: string;
  getAuthHeaders: () => Record<string, string>;
}

export default function AuditLogPanel({ apiUrl, getAuthHeaders }: AuditLogPanelProps) {
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ limit: "80" });
      if (search.trim()) qs.set("search", search.trim());
      if (roleFilter) qs.set("role", roleFilter);
      const res = await fetch(`${apiUrl}/admin/audit-logs?${qs.toString()}`, {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const data = (await res.json()) as { logs?: AuditLogRow[]; total?: number };
        setLogs(Array.isArray(data.logs) ? data.logs : []);
        setTotal(Number(data.total || 0));
      }
    } catch {}
    setLoading(false);
  }, [apiUrl, getAuthHeaders, search, roleFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchLogs();
    }, 150);
    return () => clearTimeout(timer);
  }, [fetchLogs]);

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="p-5 border-b border-gray-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="font-black text-gray-900 text-base flex items-center gap-2">
            <Shield className="w-4 h-4 text-purple-600" />
            Admin Activity Audit Log
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Immutable Tier-1 governance ledger tracking role changes, CMS edits, KYC approvals, suspensions, and moderation actions ({total} total).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs font-semibold bg-white"
          >
            <option value="">All Admin Tiers</option>
            <option value="super_admin">Tier 1 • Super Admin</option>
            <option value="admin">Tier 2 • Ops Admin</option>
            <option value="moderator">Tier 3 • Moderator</option>
          </select>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search admin or action..."
              className="pl-8 pr-3 py-1.5 border border-gray-200 rounded-lg text-xs outline-none focus:border-brand-orange w-52"
            />
          </div>

          <button
            type="button"
            onClick={() => void fetchLogs()}
            className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-12 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-brand-orange" />
        </div>
      ) : logs.length === 0 ? (
        <div className="p-12 text-center text-xs text-gray-500">
          No audit records match your filter yet. Sensitive admin actions will automatically appear here.
        </div>
      ) : (
        <div className="divide-y divide-gray-100">
          {logs.map((row) => {
            const badge = getRoleBadgeMeta(row.admin_role);
            return (
              <div
                key={row.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-gray-50/70 transition"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${badge.className}`}
                    >
                      {badge.shortLabel}
                    </span>
                    <span className="text-[11px] font-mono font-bold text-gray-800 bg-gray-100 px-2 py-0.5 rounded">
                      {row.action}
                    </span>
                    <span className="text-xs font-bold text-gray-900">
                      {row.admin_name || row.admin_email || `Admin #${row.admin_id}`}
                    </span>
                  </div>
                  <p className="text-xs text-gray-700">{row.summary}</p>
                </div>

                <div className="text-[11px] text-gray-400 shrink-0 flex sm:flex-col sm:items-end gap-2 sm:gap-0.5">
                  <span className="inline-flex items-center gap-1 font-medium text-gray-500">
                    <Clock className="w-3 h-3" />
                    {new Date(row.created_at).toLocaleString()}
                  </span>
                  {row.ip_address && <span className="font-mono text-[10px]">{row.ip_address}</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
