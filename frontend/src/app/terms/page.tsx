import { FileText } from "lucide-react";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="flex items-center gap-3 mb-8">
        <FileText className="h-6 w-6 text-cyan-400" />
        <h1 className="text-2xl font-bold text-white">Terms of Service</h1>
      </div>

      <div className="prose prose-invert prose-sm max-w-none space-y-6 text-zinc-400 leading-relaxed">
        <section>
          <h2 className="text-lg font-semibold text-zinc-200">1. Acceptable Use</h2>
          <p>
            By using EmailIntel, you agree to use the service only for lawful purposes.
            The following uses are <strong className="text-red-400">strictly prohibited</strong>:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>Stalking</strong> — Using results to track, follow, or monitor any individual</li>
            <li><strong>Harassment</strong> — Using results to harass, intimidate, or threaten any individual</li>
            <li><strong>Unauthorized surveillance</strong> — Monitoring individuals without legal authorization</li>
            <li><strong>Discrimination</strong> — Using results to discriminate in employment, housing, credit, or other protected areas</li>
            <li><strong>Doxxing</strong> — Publishing or distributing private information about individuals without consent</li>
          </ul>
          <p>
            Violation of these terms will result in immediate account termination and
            may be reported to law enforcement.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-zinc-200">2. Data Accuracy</h2>
          <p>
            Results are labeled as &quot;possible matches&quot; and &quot;evidence suggests.&quot;
            We make no guarantee of accuracy. Information should be independently
            verified before any action is taken based on it.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-zinc-200">3. Rate Limits</h2>
          <p>
            Usage is subject to rate limits that vary by account tier. Attempting to
            circumvent rate limits through multiple accounts or other means is
            prohibited.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-zinc-200">4. Reporting</h2>
          <p>
            Users may report incorrect or inappropriate results. We review reports
            and take appropriate action, including removal of inaccurate data.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-zinc-200">5. Liability</h2>
          <p>
            This service is provided &quot;as is&quot; without warranty. We are not liable for
            any damages arising from the use of this service or the information it provides.
          </p>
        </section>
      </div>
    </div>
  );
}
