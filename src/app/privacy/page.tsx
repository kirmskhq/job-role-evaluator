import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Privacy · Job Role Evaluator" };

const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

export default function Privacy() {
  const contact = CONTACT ? (
    <a href={`mailto:${CONTACT}`} className="text-brand underline underline-offset-4">
      {CONTACT}
    </a>
  ) : (
    <span>[contact email to be added]</span>
  );

  return (
    <LegalPage title="Privacy notice" updated="29 November 2026">
      <section>
        <h2>The short version</h2>
        <p>
          We don&apos;t store the job ads or CVs you paste. There are no accounts, no advertising and no tracking
          cookies. We keep a few anonymous statistics about the kinds of roles people look at.
        </p>
      </section>

      <section>
        <h2>Who is responsible</h2>
        <p>This service is run by its owner as a personal project. For any privacy question or request, contact {contact}.</p>
      </section>

      <section>
        <h2>What we process, why, and on what legal basis</h2>
        <ul>
          <li>
            <strong>The job ad and your CV (if you add one).</strong> Sent to our AI provider only to write the report you
            asked for, then discarded. We don&apos;t save them. Basis: providing the service you requested (GDPR Art.
            6(1)(b)). If you upload a CV file (PDF or Word), it is read on your own device and only its text is used; the file itself is never uploaded. A CV contains personal data, so feel free to remove your name and contact details first.
          </li>
          <li>
            <strong>Your IP address, for abuse protection.</strong> Cloudflare Turnstile checks that you&apos;re human,
            and we count requests using a salted, one-way hash of your IP that expires within an hour. Basis: our
            legitimate interest in keeping the service available and its costs under control (Art. 6(1)(f)).
          </li>
          <li>
            <strong>Anonymous statistics.</strong> After each report we save only coarse fields from the report: role
            family, seniority, industry, the job&apos;s region, country and work mode, a salary band, whether a CV was
            added, whether text or a link was used, the date, and the two-letter country code you&apos;re visiting
            from. Nothing that identifies you is kept with them: no job ad text, CV, name, contact details, IP address,
            city or exact time. Basis: legitimate interest in understanding use and improving the tool (Art. 6(1)(f)).
          </li>
        </ul>
      </section>

      <section>
        <h2>Saved reports for public job ads</h2>
        <p>
          When a report is made without a CV, we save the finished report for up to 7 days so the same job ad
          doesn&apos;t have to be processed again. It is filed under a one-way code made from the job ad text; the job
          ad text itself isn&apos;t saved. Reports made with a CV are personal and are never saved.
        </p>
      </section>

      <section>
        <h2>Page-view analytics</h2>
        <p>
          We use Vercel Web Analytics to count page views and see which pages, countries and device types visit. It
          uses no cookies and doesn&apos;t identify or track you across sites; visitors are counted using a hash that
          resets every day. Basis: legitimate interest in understanding how the site is used (Art. 6(1)(f)).
        </p>
      </section>

      <section>
        <h2>How long we keep it</h2>
        <ul>
          <li>Job ad and CV text: not stored by us.</li>
          <li>Hashed IP request counters: deleted automatically within 1 hour.</li>
          <li>Saved reports for job ads without a CV: deleted automatically after 7 days.</li>
          <li>Anonymous statistics: kept while the project runs (the most recent 50,000 entries).</li>
        </ul>
      </section>

      <section>
        <h2>Service providers we use</h2>
        <ul>
          <li>
            <strong>Groq, Inc.</strong> (USA): runs the AI model that writes the report. It processes the job ad and CV
            under its own terms and data processing agreement.
          </li>
          <li>
            <strong>Vercel Inc.</strong> (USA): hosting and cookieless page-view analytics. It handles your request
            and may keep short-lived technical logs.
          </li>
          <li>
            <strong>Upstash</strong>: stores the request counters, saved reports and anonymous statistics.
          </li>
          <li>
            <strong>Cloudflare, Inc.</strong> (USA): Turnstile bot check, which processes your IP and browser signals.
          </li>
        </ul>
        <p>
          Some of these providers are outside the EU/UK. Transfers rely on their standard safeguards, such as the EU
          Standard Contractual Clauses or the EU-US Data Privacy Framework.
        </p>
      </section>

      <section>
        <h2>Your rights</h2>
        <p>
          Depending on where you live, you can ask to access, correct or delete personal data, object to processing,
          and complain to your data protection authority. Because we don&apos;t keep your job ad, CV or IP address, there
          is usually nothing we can link back to you. Contact {contact} with any request.
        </p>
      </section>

      <section>
        <h2>Changes</h2>
        <p>If this notice changes, we&apos;ll update the date at the top of this page.</p>
      </section>
    </LegalPage>
  );
}
