"use client";

import { createSearch, getSearchStatus, ApiError, type ProfileSummary } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { ConfidenceBar } from "@/components/confidence";
import { SearchStepper, type StepStatus } from "@/components/search-stepper";
import {
  AlertTriangle,
  ArrowRight,
  Loader2,
  Mail,
  Search,
  ShieldAlert,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, Suspense } from "react";

const STATUS_TO_STEPS: Record<string, number> = {
  queued: 0,
  validating: 0,
  checking_cache: 1,
  collecting: 2,
  resolving: 3,
  scoring: 3,
  completed: 4,
  partial: 4,
  failed: -1,
};

function SearchContent() {
  const { user, token } = useAuth();
  const router = useRouter();
  const params = useSearchParams();

  const [email, setEmail] = useState(params.get("q") || "");
  const [searchId, setSearchId] = useState<string | null>(null);
  const [status, setStatus] = useState<string>("");
  const [profiles, setProfiles] = useState<ProfileSummary[]>([]);
  const [error, setError] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [noResults, setNoResults] = useState(false);
  const pollRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-search if query param is present
  useEffect(() => {
    const q = params.get("q");
    if (q && user && token && !isSearching && !searchId) {
      setEmail(q);
      startSearch(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, token]);

  const startSearch = useCallback(
    async (emailToSearch: string) => {
      if (!token) {
        console.warn("No token available, but proceeding anyway due to bypass.");
      }

      setError("");
      setIsSearching(true);
      setSearchId(null);
      setProfiles([]);
      setNoResults(false);
      setStatus("queued");

      try {
        const result = await createSearch(emailToSearch, token);
        setSearchId(result.search_id);
        setStatus(result.status);

        if (result.status === "completed") {
          // Cache hit — fetch profile immediately
          await fetchStatus(result.search_id);
        } else {
          // Start polling
          startPolling(result.search_id);
        }
      } catch (err) {
        setIsSearching(false);
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError("Failed to start search. Please try again.");
        }
      }
    },
    [token, router]
  );

  async function fetchStatus(sid: string) {
    if (!token) return;
    try {
      const result = await getSearchStatus(sid, token);
      setStatus(result.status);
      setProfiles(result.profiles);

      if (
        result.status === "completed" ||
        result.status === "partial" ||
        result.status === "failed"
      ) {
        setIsSearching(false);
        if (pollRef.current) clearInterval(pollRef.current);
        if (result.profiles.length === 0 && result.status !== "failed") {
          setNoResults(true);
        }
        if (result.error_message) {
          setError(result.error_message);
        }
      }
    } catch {
      // Keep polling
    }
  }

  function startPolling(sid: string) {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(() => fetchStatus(sid), 2000);
  }

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (email.trim()) startSearch(email.trim());
  }

  const stepIndex = STATUS_TO_STEPS[status] ?? -1;
  const steps = [
    { label: "Validating email", status: getStepStatus(0, stepIndex, status) },
    { label: "Checking cache", status: getStepStatus(1, stepIndex, status) },
    { label: "Collecting evidence", status: getStepStatus(2, stepIndex, status) },
    { label: "Correlating identities", status: getStepStatus(3, stepIndex, status) },
    { label: "Building profile", status: getStepStatus(4, stepIndex, status) },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="mb-10 text-center">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Email Intelligence Search
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          Discover publicly available information associated with an email address
        </p>
      </div>

      {/* Search form */}
      <form onSubmit={handleSubmit} className="mx-auto max-w-2xl mb-10">
        <div className="group relative flex items-center rounded-2xl border border-white/[0.06] bg-[#12121a]/80 p-1.5 transition-all focus-within:border-cyan-500/30">
          <Mail className="absolute left-5 h-5 w-5 text-zinc-600 transition-colors group-focus-within:text-cyan-500" />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter an email address..."
            disabled={isSearching}
            className="flex-1 bg-transparent py-3 pl-12 pr-4 text-sm text-white placeholder:text-zinc-600 focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={isSearching || !email.trim()}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-600/20 transition-all hover:brightness-110 disabled:opacity-50"
          >
            {isSearching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <Search className="h-4 w-4" />
                Search
              </>
            )}
          </button>
        </div>
      </form>

      {/* Error */}
      {error && !isSearching && (
        <div className="mx-auto max-w-2xl mb-8 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/[0.06] px-5 py-4">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
          <div>
            <p className="text-sm font-medium text-red-400">Search failed</p>
            <p className="mt-1 text-xs text-red-400/70">{error}</p>
          </div>
        </div>
      )}

      {/* Stepper */}
      {isSearching && (
        <div className="mx-auto max-w-2xl mb-10">
          <SearchStepper steps={steps} />
        </div>
      )}

      {/* No results */}
      {noResults && !isSearching && (
        <div className="mx-auto max-w-2xl text-center py-16">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/[0.06] bg-white/[0.03]">
            <Search className="h-6 w-6 text-zinc-600" />
          </div>
          <h3 className="text-lg font-semibold text-zinc-300">No results found</h3>
          <p className="mt-2 text-sm text-zinc-600 max-w-md mx-auto">
            No publicly available information was found for this email address,
            or the information could not be confirmed from permitted sources.
          </p>
        </div>
      )}

      {/* Partial results warning */}
      {status === "partial" && !isSearching && profiles.length > 0 && (
        <div className="mx-auto max-w-2xl mb-6 flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/[0.06] px-5 py-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div>
            <p className="text-sm font-medium text-amber-400">Partial results</p>
            <p className="mt-1 text-xs text-amber-400/70">
              Some sources could not be checked. Results below are based on the
              sources that were successfully queried.
            </p>
          </div>
        </div>
      )}

      {/* Results */}
      {profiles.length > 0 && !isSearching && (
        <div className="mx-auto max-w-2xl space-y-4">
          <h2 className="text-lg font-semibold text-white">
            Possible matches
            <span className="ml-2 text-sm font-normal text-zinc-500">
              ({profiles.length} result{profiles.length !== 1 ? "s" : ""})
            </span>
          </h2>

          {profiles.map((profile) => (
            <button
              key={profile.id}
              onClick={() => router.push(`/profile/${profile.id}`)}
              className="w-full text-left rounded-xl border border-white/[0.06] bg-[#12121a] p-5 transition-all hover:border-cyan-500/20 hover:bg-[#14141e] group"
            >
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-base font-semibold text-white group-hover:text-cyan-300 transition-colors">
                    {profile.name || "Unknown identity"}
                  </h3>
                  {profile.company && (
                    <p className="text-xs text-zinc-500 mt-0.5">{profile.company}</p>
                  )}
                </div>
                <ArrowRight className="h-4 w-4 text-zinc-600 group-hover:text-cyan-400 transition-colors" />
              </div>

              <ConfidenceBar confidence={profile.confidence} size="sm" />

              <div className="mt-3 flex gap-4 text-[11px] text-zinc-600">
                <span>{profile.identity_count} identit{profile.identity_count !== 1 ? "ies" : "y"}</span>
                <span>{profile.evidence_count} evidence record{profile.evidence_count !== 1 ? "s" : ""}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function getStepStatus(
  stepIdx: number,
  currentIdx: number,
  status: string
): StepStatus {
  if (status === "failed") {
    if (stepIdx <= currentIdx || currentIdx === -1) return "error";
    return "pending";
  }
  if (stepIdx < currentIdx) return "completed";
  if (stepIdx === currentIdx) return "active";
  return "pending";
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[calc(100vh-4rem)] items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-cyan-500" /></div>}>
      <SearchContent />
    </Suspense>
  );
}
