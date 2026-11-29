import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Privacy · Job Role Evaluator" };

export default function Privacy() {
  return (
    <LegalPage title="Privacy notice" updated="29 November 2026">
      <section>
        <h2>The short version</h2>
        <p>
          We don&apos;t store the job ads or CVs you paste, and we don&apos;t have accounts, cookies for tracking, or
          ads. We keep a few anonymous statistics about the kinds of roles people look at.
        </p>
      </section>
      <section>
        <h2>What happens to what you paste</h2>
        <ul>
          <li>The ad text, or the page at the link you give, is sent to our AI provider to write your report.</li>
          <li>If you add your CV, it is sent with the ad for this one report only. It is not saved by us.</li>
          <li>The AI provider processes the text under its own terms and may keep it briefly for abuse monitoring.</li>
        </ul>
      </section>
      <section>
        <h2>Anonymous statistics we keep</h2>
        <p>After each report we save only these coarse fields, taken from the report itself:</p>
        <ul>
          <li>role family (for example Product or Engineering), seniority and industry</li>
          <li>where the job is (world region, country, and remote, hybrid or on-site)</li>
          <li>the country you are visiting from, as a two-letter code from our host&apos;s network data (never your city or IP address)</li>
          <li>a salary band (for example GBP 90k–100k)</li>
          <li>whether a CV was added (yes/no), whether you pasted text or a link, and the date</li>
        </ul>
        <p>
          We never save the ad text, your CV, your name, contact details or IP address with these statistics. We use
          them to understand which roles people look at and to improve the tool, and may publish aggregate figures.
        </p>
      </section>
      <section>
        <h2>Abuse protection</h2>
        <p>
          To protect the service from bots we use Cloudflare Turnstile, and we count requests per IP address for up to
          one hour. Those counters expire automatically and are not linked to the statistics above.
        </p>
      </section>
      <section>
        <h2>Services we use</h2>
        <ul>
          <li>Vercel (hosting), Upstash (counters and statistics), Cloudflare Turnstile (bot check)</li>
          <li>An AI model provider that writes the report</li>
        </ul>
      </section>
      <section>
        <h2>Questions</h2>
        <p>Open an issue on the project&apos;s GitHub page to ask a question or request a change.</p>
      </section>
    </LegalPage>
  );
}
