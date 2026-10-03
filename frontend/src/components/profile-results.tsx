"use client";

import { cn } from "@/lib/utils";
import { ConfidenceBar, ConfidenceBadge } from "./confidence";
import type { IdentityItem, EvidenceItem, Signal, ProfileDetail } from "@/lib/api";
import {
  AlertTriangle,
  Building2,
  ExternalLink,
  GitBranch,
  Globe,
  MapPin,
  Briefcase,
  User,
  Link2,
  Clock,
  ShieldCheck,
  Eye,
  FileText,
} from "lucide-react";

/* ───────────────────────── Identity Card ───────────────────────── */
export function IdentityCard({ profile }: { profile: ProfileDetail }) {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-[#12121a] p-6">
      <div className="flex items-start gap-5">
        {/* Avatar */}
        {profile.avatar_url ? (
          <img
            src={profile.avatar_url}
            alt="Avatar"
            className="h-20 w-20 rounded-xl border-2 border-white/[0.06] object-cover shadow-lg"
          />
        ) : (
          <div className="flex h-20 w-20 items-center justify-center rounded-xl border-2 border-white/[0.08] bg-gradient-to-br from-zinc-800 to-zinc-900">
            <User className="h-8 w-8 text-zinc-600" />
          </div>
        )}

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-xl font-semibold text-white truncate">
              {profile.name || "Unknown identity"}
            </h2>
            <span className="shrink-0 rounded-md bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-amber-400">
              Possible match
            </span>
          </div>

          {profile.job_title && (
            <div className="flex items-center gap-1.5 text-sm text-zinc-400 mb-1">
              <Briefcase className="h-3.5 w-3.5 text-zinc-500" />
              <span>{profile.job_title}</span>
            </div>
          )}

          {profile.company && (
            <div className="flex items-center gap-1.5 text-sm text-zinc-400 mb-1">
              <Building2 className="h-3.5 w-3.5 text-zinc-500" />
              <span>{profile.company}</span>
            </div>
          )}

          {profile.location && (
            <div className="flex items-center gap-1.5 text-sm text-zinc-400">
              <MapPin className="h-3.5 w-3.5 text-zinc-500" />
              <span>{profile.location}</span>
            </div>
          )}

          <div className="mt-3">
            <ConfidenceBar confidence={profile.confidence} size="md" />
          </div>
        </div>
      </div>

      {profile.bio && (
        <p className="mt-4 text-sm text-zinc-400 border-t border-white/[0.04] pt-4 leading-relaxed">
          {profile.bio}
        </p>
      )}

      {/* Disclaimer */}
      <div className="mt-4 flex items-start gap-2 rounded-lg bg-amber-500/[0.05] border border-amber-500/10 px-3 py-2">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500/60" />
        <p className="text-[11px] text-amber-500/60 leading-relaxed">
          This is a <strong>possible identity match</strong> based on publicly available data.
          Results may contain inaccuracies and should not be treated as confirmed fact.
        </p>
      </div>
    </div>
  );
}

/* ───────────────────── Platform Identity Card ─────────────────── */
const platformIcons: Record<string, typeof GitBranch> = {
  github: GitBranch,
  domain: Globe,
  gravatar: User,
};

const platformColors: Record<string, string> = {
  github: "from-zinc-700 to-zinc-800 border-zinc-600/20",
  domain: "from-blue-900/30 to-blue-950/30 border-blue-500/10",
  gravatar: "from-purple-900/30 to-purple-950/30 border-purple-500/10",
};

export function PlatformCard({ identity }: { identity: IdentityItem }) {
  const Icon = platformIcons[identity.platform] || Globe;
  const gradient = platformColors[identity.platform] || "from-zinc-800 to-zinc-900 border-zinc-700/20";

  return (
    <div
      className={cn(
        "rounded-xl border bg-gradient-to-br p-5 transition-all hover:border-white/10",
        gradient
      )}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Icon className="h-5 w-5 text-zinc-300" />
          <span className="text-sm font-semibold text-zinc-200 capitalize">
            {identity.platform}
          </span>
        </div>
        <ConfidenceBadge confidence={identity.confidence} />
      </div>

      {identity.display_name && (
        <p className="text-sm text-white font-medium mb-1">{identity.display_name}</p>
      )}
      {identity.username && (
        <p className="text-xs text-zinc-500 font-mono mb-2">@{identity.username}</p>
      )}
      {identity.bio && (
        <p className="text-xs text-zinc-400 mb-3 line-clamp-2">{identity.bio}</p>
      )}

      {identity.profile_url && (
        <a
          href={identity.profile_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.04] border border-white/[0.06] px-3 py-1.5 text-xs text-cyan-400 transition-colors hover:bg-white/[0.08] hover:text-cyan-300"
        >
          <ExternalLink className="h-3 w-3" />
          View source
        </a>
      )}
    </div>
  );
}

/* ───────────────────── Confidence Signals ──────────────────────── */
export function SignalsPanel({ signals }: { signals: Signal[] }) {
  const strengthIcons: Record<string, typeof ShieldCheck> = {
    strong: ShieldCheck,
    medium: Eye,
    weak: FileText,
  };
  const strengthColors: Record<string, string> = {
    strong: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    medium: "text-amber-400 bg-amber-500/10 border-amber-500/20",
    weak: "text-zinc-400 bg-zinc-500/10 border-zinc-500/20",
  };

  return (
    <div className="rounded-xl border border-white/[0.06] bg-[#12121a] p-5">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-300 mb-4">
        <ShieldCheck className="h-4 w-4 text-cyan-400" />
        Confidence Signals
      </h3>
      <div className="space-y-2">
        {signals.map((signal, i) => {
          const Icon = strengthIcons[signal.strength] || FileText;
          return (
            <div
              key={i}
              className="flex items-start gap-3 rounded-lg bg-white/[0.02] border border-white/[0.04] px-3 py-2.5"
            >
              <div
                className={cn(
                  "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border",
                  strengthColors[signal.strength]
                )}
              >
                <Icon className="h-3 w-3" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-300">
                    {signal.type.replace(/_/g, " ")}
                  </span>
                  <span
                    className={cn(
                      "text-[10px] font-semibold uppercase tracking-wider rounded-full px-1.5 py-0.5 border",
                      strengthColors[signal.strength]
                    )}
                  >
                    {signal.strength}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  {signal.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ───────────────────── Evidence Table ──────────────────────────── */
export function EvidenceTable({ evidence }: { evidence: EvidenceItem[] }) {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-[#12121a] overflow-hidden">
      <div className="flex items-center gap-2 border-b border-white/[0.04] px-5 py-3">
        <FileText className="h-4 w-4 text-cyan-400" />
        <h3 className="text-sm font-semibold text-zinc-300">Evidence Trail</h3>
        <span className="ml-auto text-[11px] text-zinc-600 font-mono">
          {evidence.length} record{evidence.length !== 1 ? "s" : ""}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/[0.04] text-[11px] uppercase tracking-wider text-zinc-600">
              <th className="px-5 py-2.5 font-medium">Field</th>
              <th className="px-5 py-2.5 font-medium">Value</th>
              <th className="px-5 py-2.5 font-medium">Source</th>
              <th className="px-5 py-2.5 font-medium">Confidence</th>
              <th className="px-5 py-2.5 font-medium">Collected</th>
              <th className="px-5 py-2.5 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {evidence.map((ev) => (
              <tr
                key={ev.id}
                className="border-b border-white/[0.02] transition-colors hover:bg-white/[0.02]"
              >
                <td className="px-5 py-2.5 font-mono text-zinc-400">
                  {ev.field}
                </td>
                <td className="px-5 py-2.5 text-zinc-300 max-w-[200px] truncate">
                  {ev.value}
                </td>
                <td className="px-5 py-2.5">
                  <span className="inline-flex items-center gap-1 rounded-md bg-white/[0.04] border border-white/[0.06] px-1.5 py-0.5 text-[10px] font-medium text-zinc-400">
                    {ev.source_platform}
                  </span>
                </td>
                <td className="px-5 py-2.5">
                  <ConfidenceBar
                    confidence={ev.confidence}
                    size="sm"
                    className="w-24"
                  />
                </td>
                <td className="px-5 py-2.5 text-zinc-600 font-mono whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {new Date(ev.collected_at).toLocaleDateString()}
                  </div>
                </td>
                <td className="px-5 py-2.5">
                  {ev.source_url && (
                    <a
                      href={ev.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-cyan-500 hover:text-cyan-400 transition-colors"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
