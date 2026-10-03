"use client";

import { signup, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Check, Eye, Loader2, Lock, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function SignupPage() {
  const { setAuth } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tosAccepted, setTosAccepted] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!tosAccepted) {
      setError("You must accept the Terms of Service to create an account.");
      return;
    }
    setLoading(true);
    try {
      const result = await signup(email, password, tosAccepted);
      setAuth(result.access_token, result.user);
      router.push("/search");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Signup failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/20">
            <Eye className="h-6 w-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">Create account</h1>
          <p className="mt-1.5 text-sm text-zinc-500">
            Sign up for EmailIntel to start investigating
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-600" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
                className="w-full rounded-xl border border-white/[0.06] bg-[#12121a] py-3 pl-10 pr-4 text-sm text-white placeholder:text-zinc-600 transition-colors focus:border-cyan-500/30"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-600" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                placeholder="Minimum 8 characters"
                className="w-full rounded-xl border border-white/[0.06] bg-[#12121a] py-3 pl-10 pr-4 text-sm text-white placeholder:text-zinc-600 transition-colors focus:border-cyan-500/30"
              />
            </div>
          </div>

          {/* Terms of Service */}
          <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-4">
            <label className="flex items-start gap-3 cursor-pointer">
              <div className="mt-0.5">
                <div
                  className={`flex h-5 w-5 items-center justify-center rounded border transition-all ${
                    tosAccepted
                      ? "border-cyan-500 bg-cyan-500"
                      : "border-zinc-600 bg-transparent"
                  }`}
                  onClick={() => setTosAccepted(!tosAccepted)}
                >
                  {tosAccepted && <Check className="h-3 w-3 text-white" />}
                </div>
              </div>
              <span className="text-xs text-zinc-400 leading-relaxed" onClick={() => setTosAccepted(!tosAccepted)}>
                I agree to the{" "}
                <Link
                  href="/terms"
                  className="text-cyan-500 hover:text-cyan-400"
                  onClick={(e) => e.stopPropagation()}
                >
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link
                  href="/privacy"
                  className="text-cyan-500 hover:text-cyan-400"
                  onClick={(e) => e.stopPropagation()}
                >
                  Privacy Policy
                </Link>
                . I understand that this tool must not be used for stalking,
                harassment, or unauthorized surveillance of individuals.
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading || !tosAccepted}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-600/20 transition-all hover:shadow-cyan-500/30 hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              "Create account"
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-zinc-600">
          Already have an account?{" "}
          <Link href="/login" className="text-cyan-500 hover:text-cyan-400 transition-colors">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
