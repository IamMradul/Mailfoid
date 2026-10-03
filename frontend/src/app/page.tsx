"use client";

import { useAuth } from "@/lib/auth-context";
import {
  ArrowRight,
  Database,
  Eye,
  FileSearch,
  Fingerprint,
  Mail,
  Search,
  Shield,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LandingPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (email.trim()) {
      router.push(`/search?q=${encodeURIComponent(email.trim())}`);
    }
  }

  return (
    <div className="bg-grid">
      {/* Hero */}
      <section className="relative overflow-hidden">
        {/* Background glow */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/2 top-0 -translate-x-1/2 h-[600px] w-[800px] rounded-full bg-cyan-500/[0.04] blur-[120px]" />
          <div className="absolute right-1/4 top-1/3 h-[400px] w-[400px] rounded-full bg-blue-500/[0.03] blur-[100px]" />
        </div>

        <div className="relative mx-auto max-w-4xl px-4 pb-24 pt-20 sm:px-6 text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-500/20 bg-cyan-500/[0.06] px-4 py-1.5">
            <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
            <span className="text-xs font-medium text-cyan-400">
              Open-Source Intelligence Platform
            </span>
          </div>

          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Email Intelligence
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-zinc-400 leading-relaxed sm:text-xl">
            Discover publicly available information associated with an email
            address. Evidence-based results with full source transparency.
          </p>

          {/* Search box */}
          <form
            onSubmit={handleSearch}
            className="mx-auto mt-10 max-w-xl"
          >
            <div className="group relative flex items-center rounded-2xl border border-white/[0.06] bg-[#12121a]/80 p-1.5 shadow-2xl shadow-black/40 backdrop-blur transition-all focus-within:border-cyan-500/30 focus-within:shadow-cyan-500/5">
              <Mail className="absolute left-5 h-5 w-5 text-zinc-600 transition-colors group-focus-within:text-cyan-500" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter an email address to investigate..."
                className="flex-1 bg-transparent py-3.5 pl-12 pr-4 text-sm text-white placeholder:text-zinc-600 focus:outline-none sm:text-base"
              />
              <button
                type="submit"
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-600/20 transition-all hover:shadow-cyan-500/30 hover:brightness-110 active:scale-[0.98]"
              >
                <Search className="h-4 w-4" />
                Investigate
              </button>
            </div>
          </form>

          {/* Disclaimer */}
          <p className="mt-6 text-xs text-zinc-600 max-w-lg mx-auto leading-relaxed">
            Results are based on publicly available or permitted data sources
            and may contain inaccuracies. This tool must not be used for
            stalking, harassment, or unauthorized surveillance.
          </p>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-white/[0.04] py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-center text-2xl font-bold text-white sm:text-3xl">
            How it works
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-sm text-zinc-500">
            Transparent, evidence-based intelligence gathering from permitted public sources.
          </p>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Fingerprint,
                title: "Public Profile Discovery",
                description:
                  "Searches public APIs and profiles to find accounts associated with the email address.",
                gradient: "from-cyan-500/10 to-cyan-600/5",
                iconColor: "text-cyan-400",
              },
              {
                icon: Database,
                title: "Identity Correlation",
                description:
                  "Cross-references evidence from multiple sources to identify possible matches with transparent scoring.",
                gradient: "from-blue-500/10 to-blue-600/5",
                iconColor: "text-blue-400",
              },
              {
                icon: FileSearch,
                title: "Evidence-Based Results",
                description:
                  "Every discovered attribute comes with its source, confidence level, and collection timestamp.",
                gradient: "from-violet-500/10 to-violet-600/5",
                iconColor: "text-violet-400",
              },
              {
                icon: Shield,
                title: "Source Transparency",
                description:
                  "Full audit trail showing exactly where each piece of information was found, with direct links to sources.",
                gradient: "from-emerald-500/10 to-emerald-600/5",
                iconColor: "text-emerald-400",
              },
            ].map((feature) => (
              <div
                key={feature.title}
                className={`group rounded-xl border border-white/[0.06] bg-gradient-to-b ${feature.gradient} p-6 transition-all hover:border-white/[0.10] hover:scale-[1.02]`}
              >
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.03]">
                  <feature.icon className={`h-5 w-5 ${feature.iconColor}`} />
                </div>
                <h3 className="text-sm font-semibold text-white">
                  {feature.title}
                </h3>
                <p className="mt-2 text-xs text-zinc-500 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-white/[0.04] py-16">
        <div className="mx-auto max-w-2xl px-4 text-center sm:px-6">
          <h2 className="text-xl font-bold text-white sm:text-2xl">
            Ready to investigate?
          </h2>
          <p className="mt-3 text-sm text-zinc-500">
            Create a free account to start searching. Rate limits apply.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              href="/signup"
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-600/20 transition-all hover:shadow-cyan-500/30 hover:brightness-110"
            >
              Get started
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/privacy"
              className="rounded-xl border border-white/[0.08] px-6 py-3 text-sm font-medium text-zinc-400 transition-colors hover:border-white/[0.12] hover:text-white"
            >
              Privacy policy
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.04] py-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-cyan-500" />
            <span className="text-sm font-semibold text-zinc-400">
              Email<span className="text-cyan-500">Intel</span>
            </span>
          </div>
          <div className="flex gap-6 text-xs text-zinc-600">
            <Link href="/privacy" className="hover:text-zinc-400 transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-zinc-400 transition-colors">Terms</Link>
            <Link href="/suppression" className="hover:text-zinc-400 transition-colors">Request Removal</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
