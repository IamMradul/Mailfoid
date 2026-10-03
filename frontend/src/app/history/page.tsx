"use client";

import { getSearchHistory, type SearchHistoryItem } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Hash,
  Loader2,
  Search,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function HistoryPage() {
  const { token } = useAuth();
  const [searches, setSearches] = useState<SearchHistoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, page]);

  async function loadHistory() {
    setLoading(true);
    try {
      const data = await getSearchHistory(token!, page);
      setSearches(data.searches);
      setTotal(data.total);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }

  const totalPages = Math.ceil(total / 20);

  const statusColors: Record<string, string> = {
    completed: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    partial: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    failed: "bg-red-500/10 text-red-400 border-red-500/20",
    queued: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Search History</h1>
        <p className="mt-1.5 text-sm text-zinc-500">
          Your past email intelligence searches
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-cyan-500" />
        </div>
      ) : searches.length === 0 ? (
        <div className="text-center py-20">
          <Search className="mx-auto mb-3 h-8 w-8 text-zinc-700" />
          <h3 className="text-lg font-semibold text-zinc-400">No searches yet</h3>
          <p className="mt-1.5 text-sm text-zinc-600">
            Start investigating by searching for an email address
          </p>
          <Link
            href="/search"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-cyan-500"
          >
            <Search className="h-4 w-4" />
            New search
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {searches.map((search) => (
              <Link
                key={search.search_id}
                href={`/search/${search.search_id}`}
                className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#12121a] px-5 py-4 transition-all hover:border-cyan-500/20 hover:bg-[#14141e]"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.03]">
                    <Hash className="h-4 w-4 text-zinc-500" />
                  </div>
                  <div>
                    <p className="text-sm font-mono text-zinc-300 truncate max-w-[200px]">
                      {search.email_hash.substring(0, 16)}...
                    </p>
                    <div className="mt-1 flex items-center gap-3 text-[11px] text-zinc-600">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(search.created_at).toLocaleString()}
                      </span>
                      <span>{search.profile_count} profile{search.profile_count !== 1 ? "s" : ""}</span>
                    </div>
                  </div>
                </div>

                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider ${
                    statusColors[search.status] || "bg-zinc-800 text-zinc-500 border-zinc-700"
                  }`}
                >
                  {search.status}
                </span>
              </Link>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-4">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-zinc-400 hover:text-white disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <span className="text-sm text-zinc-600">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-zinc-400 hover:text-white disabled:opacity-30"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
