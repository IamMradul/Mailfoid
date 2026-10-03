"use client";

import {
  getAdminStats,
  getAdminReports,
  updateReportStatus,
  type AdminStats,
  type AdminReport,
  ApiError,
} from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";
import {
  Activity,
  BarChart3,
  Check,
  Clock,
  Database,
  Flag,
  Loader2,
  Search,
  Server,
  ShieldAlert,
  Users,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";

export default function AdminPage() {
  const { token, user } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [reportPage, setReportPage] = useState(1);
  const [reportTotal, setReportTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "reports">("overview");

  useEffect(() => {
    if (token && user?.is_admin) {
      loadData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, user, reportPage]);

  async function loadData() {
    setLoading(true);
    try {
      const [statsData, reportsData] = await Promise.all([
        getAdminStats(token!),
        getAdminReports(token!, reportPage),
      ]);
      setStats(statsData);
      setReports(reportsData.reports);
      setReportTotal(reportsData.total);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }

  async function handleReportAction(reportId: string, newStatus: string) {
    try {
      await updateReportStatus(reportId, newStatus, token!);
      loadData();
    } catch {
      // silent
    }
  }

  if (!user?.is_admin) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center">
        <div className="text-center">
          <ShieldAlert className="mx-auto mb-3 h-8 w-8 text-red-400" />
          <h2 className="text-lg font-semibold text-white">Access denied</h2>
          <p className="mt-1.5 text-sm text-zinc-500">Admin privileges required</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-500" />
      </div>
    );
  }

  const statusColors: Record<string, string> = {
    pending: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    reviewing: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    resolved: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    dismissed: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
        <p className="mt-1.5 text-sm text-zinc-500">
          Platform analytics and report management
        </p>
      </div>

      {/* Tabs */}
      <div className="mb-8 flex gap-1 rounded-lg border border-white/[0.06] bg-white/[0.02] p-1 w-fit">
        {(["overview", "reports"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              "rounded-md px-4 py-2 text-sm font-medium transition-colors capitalize",
              activeTab === tab
                ? "bg-white/[0.08] text-white"
                : "text-zinc-500 hover:text-zinc-300"
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "overview" && stats && (
        <>
          {/* Stat cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
            {[
              {
                label: "Total Searches",
                value: stats.total_searches,
                icon: Search,
                color: "text-cyan-400",
              },
              {
                label: "Total Users",
                value: stats.total_users,
                icon: Users,
                color: "text-blue-400",
              },
              {
                label: "Avg Search Time",
                value: stats.avg_search_time_seconds
                  ? `${stats.avg_search_time_seconds}s`
                  : "N/A",
                icon: Clock,
                color: "text-amber-400",
              },
              {
                label: "Pending Reports",
                value: stats.pending_reports,
                icon: Flag,
                color: stats.pending_reports > 0 ? "text-red-400" : "text-emerald-400",
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-white/[0.06] bg-[#12121a] p-5"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] uppercase tracking-wider text-zinc-600 font-medium">
                    {stat.label}
                  </span>
                  <stat.icon className={cn("h-4 w-4", stat.color)} />
                </div>
                <p className="text-2xl font-bold text-white font-mono">{stat.value}</p>
              </div>
            ))}
          </div>

          {/* Search status breakdown */}
          <div className="grid gap-6 lg:grid-cols-2 mb-8">
            <div className="rounded-xl border border-white/[0.06] bg-[#12121a] p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-300 mb-4">
                <BarChart3 className="h-4 w-4 text-cyan-400" />
                Search Status Breakdown
              </h3>
              <div className="space-y-2">
                {Object.entries(stats.status_counts).map(([status, count]) => (
                  <div key={status} className="flex items-center justify-between">
                    <span className="text-xs text-zinc-400 capitalize">{status}</span>
                    <div className="flex items-center gap-3">
                      <div className="w-32 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-cyan-500/60"
                          style={{
                            width: `${stats.total_searches ? (count / stats.total_searches) * 100 : 0}%`,
                          }}
                        />
                      </div>
                      <span className="text-xs font-mono text-zinc-500 w-8 text-right">
                        {count}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Collector health */}
            <div className="rounded-xl border border-white/[0.06] bg-[#12121a] p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-300 mb-4">
                <Server className="h-4 w-4 text-cyan-400" />
                Collector Health
              </h3>
              <div className="space-y-3">
                {Object.entries(stats.collector_health).map(([name, health]) => (
                  <div
                    key={name}
                    className="flex items-center justify-between rounded-lg border border-white/[0.04] bg-white/[0.02] px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <Zap className="h-4 w-4 text-zinc-500" />
                      <span className="text-sm font-medium text-zinc-300 capitalize">
                        {name}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-zinc-600 font-mono">
                        {health.total_evidence} records
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider border",
                          health.status === "operational"
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                            : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                        )}
                      >
                        {health.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Cache info */}
              <div className="mt-4 flex items-center justify-between rounded-lg border border-white/[0.04] bg-white/[0.02] px-4 py-3">
                <div className="flex items-center gap-3">
                  <Database className="h-4 w-4 text-zinc-500" />
                  <span className="text-sm font-medium text-zinc-300">Cache</span>
                </div>
                <span className="text-xs text-zinc-500 font-mono">
                  {stats.cache.cached_entries} entries
                </span>
              </div>
            </div>
          </div>
        </>
      )}

      {activeTab === "reports" && (
        <div className="rounded-xl border border-white/[0.06] bg-[#12121a] overflow-hidden">
          <div className="flex items-center gap-2 border-b border-white/[0.04] px-5 py-3">
            <Flag className="h-4 w-4 text-red-400" />
            <h3 className="text-sm font-semibold text-zinc-300">Report Queue</h3>
            <span className="ml-auto text-[11px] text-zinc-600 font-mono">
              {reportTotal} total
            </span>
          </div>

          {reports.length === 0 ? (
            <div className="py-16 text-center">
              <Check className="mx-auto mb-3 h-8 w-8 text-emerald-400" />
              <p className="text-sm text-zinc-400">No reports to review</p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.03]">
              {reports.map((report) => (
                <div key={report.id} className="px-5 py-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-mono text-zinc-500">
                          Profile: {report.profile_id.substring(0, 8)}...
                        </span>
                        <span
                          className={cn(
                            "rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase",
                            statusColors[report.status] || "bg-zinc-800 text-zinc-500"
                          )}
                        >
                          {report.status}
                        </span>
                      </div>
                      <p className="text-sm text-zinc-300 mb-1">{report.reason}</p>
                      <p className="text-[11px] text-zinc-600">
                        Reported {new Date(report.created_at).toLocaleString()}
                      </p>
                    </div>

                    {report.status === "pending" && (
                      <div className="flex gap-2 shrink-0">
                        <button
                          onClick={() => handleReportAction(report.id, "resolved")}
                          className="flex items-center gap-1 rounded-lg bg-emerald-600/20 border border-emerald-500/20 px-3 py-1.5 text-xs text-emerald-400 hover:bg-emerald-600/30"
                        >
                          <Check className="h-3 w-3" />
                          Resolve
                        </button>
                        <button
                          onClick={() => handleReportAction(report.id, "dismissed")}
                          className="flex items-center gap-1 rounded-lg bg-zinc-600/20 border border-zinc-500/20 px-3 py-1.5 text-xs text-zinc-400 hover:bg-zinc-600/30"
                        >
                          <X className="h-3 w-3" />
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
