"use client";

import { createSuppressionRequest, ApiError } from "@/lib/api";
import { Loader2, Mail, Shield, Check } from "lucide-react";
import { useState } from "react";

export default function SuppressionPage() {
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await createSuppressionRequest(email, reason);
      setSuccess(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Request failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="flex items-center gap-3 mb-8">
        <Shield className="h-6 w-6 text-cyan-400" />
        <h1 className="text-2xl font-bold text-white">Request Removal</h1>
      </div>

      <p className="text-sm text-zinc-400 mb-8 leading-relaxed">
        If you are the subject of a profile in our system, you have the right to request
        removal of your data. We comply with GDPR and applicable US state data-broker laws.
        A verification email will be sent to the address you provide to confirm your identity.
      </p>

      {success ? (
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-8 text-center">
          <Check className="mx-auto mb-4 h-10 w-10 text-emerald-400" />
          <h2 className="text-lg font-semibold text-white">Request submitted</h2>
          <p className="mt-2 text-sm text-zinc-400">
            A verification email has been sent. Please check your inbox and click the
            confirmation link to complete the removal process.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">
              Your email address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-600" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="The email address you want removed from results"
                className="w-full rounded-xl border border-white/[0.06] bg-[#12121a] py-3 pl-10 pr-4 text-sm text-white placeholder:text-zinc-600 transition-colors focus:border-cyan-500/30"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">
              Reason for removal
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
              minLength={10}
              rows={4}
              placeholder="Please provide a reason for the removal request (minimum 10 characters)..."
              className="w-full rounded-xl border border-white/[0.06] bg-[#12121a] px-4 py-3 text-sm text-white placeholder:text-zinc-600 resize-none transition-colors focus:border-cyan-500/30"
            />
          </div>

          <button
            type="submit"
            disabled={loading || email.length === 0 || reason.length < 10}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-600/20 transition-all hover:brightness-110 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              "Submit removal request"
            )}
          </button>

          <p className="text-[11px] text-zinc-600 text-center">
            We will send a verification email to confirm your identity.
            No account or login is required to submit this request.
          </p>
        </form>
      )}
    </div>
  );
}
