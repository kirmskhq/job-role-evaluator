import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Terms · Job Role Evaluator" };

export default function Terms() {
  return (
    <LegalPage title="Terms of use" updated="29 November 2026">
      <section>
        <h2>What this is</h2>
        <p>
          Job Role Evaluator is a free tool that uses AI to summarise a job ad you provide. By using it, you agree to
          these terms.
        </p>
      </section>
      <section>
        <h2>Guidance, not advice</h2>
        <ul>
          <li>Reports are written by an AI model and can be wrong or incomplete.</li>
          <li>Salary figures are estimates unless the job ad states them. Check them before you rely on them.</li>
          <li>Nothing here is career, legal, financial or recruitment advice. Decisions are yours.</li>
        </ul>
      </section>
      <section>
        <h2>Fair use</h2>
        <ul>
          <li>Only paste content you have the right to share. Don&apos;t paste other people&apos;s personal data.</li>
          <li>You must be at least 16 to use the service.</li>
          <li>Don&apos;t use automated tools to send requests or try to get around the limits.</li>
          <li>We may limit or block use that looks abusive, and the service may change or stop at any time.</li>
        </ul>
      </section>
      <section>
        <h2>No warranty</h2>
        <p>
          The service is provided &quot;as is&quot;, without warranties of any kind. To the extent the law allows, we
          aren&apos;t liable for losses arising from its use.
        </p>
      </section>
      <section>
        <h2>Your data</h2>
        <p>
          See the <Link href="/privacy" className="text-brand underline underline-offset-4">privacy notice</Link> for
          what is and isn&apos;t kept.
        </p>
      </section>
    </LegalPage>
  );
}
