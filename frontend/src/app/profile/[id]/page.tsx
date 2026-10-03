"use client";

import { getProfile, createReport, ApiError, type ProfileDetail } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  EvidenceTable,
  IdentityCard,
  PlatformCard,
  SignalsPanel,
} from "@/components/profile-results";
import {
  AlertTriangle,
  ArrowLeft,
  Flag,
  Loader2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function ProfilePage() {
  const { token } = useAuth();
  const params = useParams();
  const profileId = params.id as string;

  const [profile, setProfile] = useState<ProfileDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Report modal state
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportLoading, setReportLoading] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);
  const [reportError, setReportError] = useState("");

  useEffect(() => {
    if (token && profileId) {
      loadProfile();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, profileId]);

  async function loadProfile() {
    try {
      const data = await getProfile(profileId, token!);
      setProfile(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load profile");
    } finally {
      setLoading(false);
    }
  }

  async function handleReport(e: React.FormEvent) {
    e.preventDefault();
    setReportError("");
    setReportLoading(true);
    try {
      await createReport(profileId, reportReason, token!);
      setReportSuccess(true);
      setTimeout(() => {
        setShowReport(false);
        setReportSuccess(false);
        setReportReason("");
      }, 2000);
    } catch (err) {
      setReportError(err instanceof ApiError ? err.message : "Failed to submit report");
    } finally {
      setReportLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-500" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <AlertTriangle className="mx-auto mb-4 h-8 w-8 text-red-400" />
        <h2 className="text-lg font-semibold text-white">
          {error || "Profile not found"}
        </h2>
        <Link
          href="/search"
          className="mt-4 inline-flex items-center gap-2 text-sm text-cyan-500 hover:text-cyan-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to search
        </Link>
      </div>
    );
  }

  const signals = profile.confidence_signals?.signals || [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <Link
          href="/search"
          className="flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-300 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to search
        </Link>
        <button
          onClick={() => setShowReport(true)}
          className="flex items-center gap-1.5 rounded-lg border border-white/[0.06] bg-white/[0.03] px-3 py-1.5 text-xs text-zinc-400 hover:border-red-500/20 hover:text-red-400 transition-colors"
        >
          <Flag className="h-3 w-3" />
          Report issue
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        {/* Main content */}
        <div className="space-y-6">
          {/* Identity card */}
          <IdentityCard profile={profile} />

          {/* Platform identities */}
          {profile.identities.length > 0 && (
            <div>
              <h3 className="mb-4 text-sm font-semibold text-zinc-300">
                Platform Identities
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                {profile.identities.map((identity) => (
                  <PlatformCard key={identity.id} identity={identity} />
                ))}
              </div>
            </div>
          )}

          {/* Evidence table */}
          {profile.evidence.length > 0 && (
            <EvidenceTable evidence={profile.evidence} />
          )}
        </div>

        {/* Sidebar — signals */}
        <div className="space-y-6">
          {signals.length > 0 && <SignalsPanel signals={signals} />}

          {/* Info notice */}
          <div className="rounded-xl border border-white/[0.06] bg-[#12121a] p-5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
              About these results
            </h4>
            <ul className="space-y-2 text-[11px] text-zinc-500 leading-relaxed">
              <li>• Information is from publicly available sources only</li>
              <li>• "Possible match" means evidence suggests but does not confirm identity</li>
              <li>• Confidence scores reflect the strength and corroboration of evidence</li>
              <li>• Results may contain inaccuracies and should be independently verified</li>
              <li>• Use the "Report issue" button to flag incorrect information</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Report Modal */}
      {showReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="w-full max-w-md rounded-2xl border border-white/[0.06] bg-[#12121a] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">
                Report incorrect result
              </h3>
              <button
                onClick={() => setShowReport(false)}
                className="rounded-lg p-1 text-zinc-500 hover:bg-white/[0.04] hover:text-zinc-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {reportSuccess ? (
              <div className="text-center py-6">
                <p className="text-sm text-emerald-400">
                  Report submitted successfully. Thank you!
                </p>
              </div>
            ) : (
              <form onSubmit={handleReport} className="space-y-4">
                {reportError && (
                  <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-400">
                    {reportError}
                  </div>
                )}
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    What&apos;s wrong with this result?
                  </label>
                  <textarea
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    required
                    minLength={10}
                    rows={4}
                    placeholder="Please describe the issue (minimum 10 characters)..."
                    className="w-full rounded-xl border border-white/[0.06] bg-white/[0.03] px-4 py-3 text-sm text-white placeholder:text-zinc-600 resize-none focus:border-cyan-500/30"
                  />
                </div>
                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowReport(false)}
                    className="rounded-lg px-4 py-2 text-sm text-zinc-400 hover:text-zinc-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={reportLoading || reportReason.length < 10}
                    className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-500 disabled:opacity-50"
                  >
                    {reportLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Flag className="h-3.5 w-3.5" />
                    )}
                    Submit report
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
