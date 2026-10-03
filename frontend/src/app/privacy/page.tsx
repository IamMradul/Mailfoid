import { Shield } from "lucide-react";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="flex items-center gap-3 mb-8">
        <Shield className="h-6 w-6 text-cyan-400" />
        <h1 className="text-2xl font-bold text-white">Privacy Policy</h1>
      </div>

      <div className="prose prose-invert prose-sm max-w-none space-y-6 text-zinc-400 leading-relaxed">
        <section>
          <h2 className="text-lg font-semibold text-zinc-200">1. Data We Collect</h2>
          <p>
            EmailIntel collects the minimum data necessary to operate the service:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Your email address and hashed password for account authentication</li>
            <li>Email addresses you search (stored as SHA-256 hashes for cache/lookup; raw emails are not retained longer than needed for search processing)</li>
            <li>Search results derived from publicly available sources</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-zinc-200">2. How We Use Data</h2>
          <p>We use collected data solely to:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Authenticate your account and enforce rate limits</li>
            <li>Process your search requests against permitted public data sources</li>
            <li>Cache results to reduce redundant API calls</li>
            <li>Maintain search history for your reference</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-zinc-200">3. Data Sources</h2>
          <p>
            All information presented in search results comes from publicly available
            or permitted data sources. We never bypass authentication, CAPTCHA,
            rate limits, private profiles, access controls, or robots.txt/ToS
            restrictions.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-zinc-200">4. Data Retention</h2>
          <p>
            Evidence data is automatically purged after {"{EVIDENCE_RETENTION_DAYS}"} days
            (configurable). You may request deletion of your account and associated
            data at any time.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-zinc-200">5. Right to Removal</h2>
          <p>
            If you are the subject of a profile in our system, you have the right to
            request removal of your data. Use the{" "}
            <a href="/suppression" className="text-cyan-400 hover:text-cyan-300">
              suppression request form
            </a>{" "}
            to initiate this process. We will verify your identity via email confirmation
            before processing the removal.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-zinc-200">6. Contact</h2>
          <p>
            For privacy concerns, contact the platform administrator.
          </p>
        </section>
      </div>
    </div>
  );
}
