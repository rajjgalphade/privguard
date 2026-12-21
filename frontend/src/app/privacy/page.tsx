import React from "react";
import Link from "next/link";
import { ShieldCheck, ArrowLeft, Mail, Trash2, Lock, Clock, Users, FileCheck2 } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

export const metadata = {
  title: "Privacy Policy | PrivGuard",
  description:
    "PrivGuard Privacy Policy compliant with EU GDPR (Articles 5–37) and India DPDPA 2023 (Sections 4–13).",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-[#FAF9F5] dark:bg-[#0F172A] bg-engineering-grid text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors">
      <header className="sticky top-0 z-50 border-b border-slate-200 dark:border-slate-700/80 bg-[#FAF9F5]/90 dark:bg-[#0F172A]/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shadow-xs">
              <ShieldCheck className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
            <span className="font-bold text-lg tracking-tight text-slate-900 dark:text-white">
              PrivGuard
            </span>
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#162032] border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-[#1E293B] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Back to Home
            </Link>
            <ThemeToggle className="border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#162032] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1E293B]" />
          </div>
        </div>
      </header>

      <main className="flex-1 py-12 sm:py-16 px-4 sm:px-6">
        <article className="max-w-4xl mx-auto space-y-8">
          <div className="space-y-3 border-b border-slate-200 dark:border-slate-700/80 pb-8">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider px-3 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#162032] text-slate-700 dark:text-slate-200">
              GDPR Articles 5–37 · India DPDPA 2023 Sections 4–13
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
              Privacy Policy &amp; Data Protection Notice
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Effective Date: December 21, 2026 · Data Fiduciary / Controller: PrivGuard Operations. This
              itemized privacy notice explains clearly what personal data we collect, the lawful purpose for
              each processing activity, how long data is retained, and how you can exercise your statutory
              rights under the EU General Data Protection Regulation (GDPR) and India&apos;s Digital Personal
              Data Protection Act, 2023 (DPDPA 2023).
            </p>
          </div>

          <section className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#162032] p-6 sm:p-8 space-y-3 shadow-xs">
            <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-semibold text-sm font-mono uppercase tracking-wider">
              <FileCheck2 className="w-4 h-4" aria-hidden="true" />
              1. Personal Data Collected &amp; Data Minimization (GDPR Art. 5(1)(c), Art. 13 · DPDPA Sec. 4–5)
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              We strictly limit personal data collection to what is necessary to provide workspace
              authentication and privacy compliance auditing:
            </p>
            <ul className="list-disc pl-5 text-sm text-slate-700 dark:text-slate-300 space-y-1.5">
              <li>
                <strong>Account &amp; Workspace Identity:</strong> Verified email address, optional organization
                workspace name, and cryptographically hashed passwords (bcrypt).
              </li>
              <li>
                <strong>Submitted Audit Targets:</strong> Public website URLs, uploaded privacy policy
                documents (.pdf, .txt, .md), or pasted legal policy drafts explicitly submitted by you for
                compliance analysis.
              </li>
              <li>
                <strong>Security &amp; Audit Logs:</strong> Request identifiers and timestamps needed for
                rate limiting, abuse prevention, and tenant isolation. We do not deploy third-party
                behavioral advertising cookies or cross-site tracking pixels.
              </li>
            </ul>
          </section>

          <section className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#162032] p-6 sm:p-8 space-y-3 shadow-xs">
            <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-semibold text-sm font-mono uppercase tracking-wider">
              <Lock className="w-4 h-4" aria-hidden="true" />
              2. Explicit Affirmative Consent &amp; Withdrawal Parity (GDPR Art. 7 · DPDPA Sec. 6)
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              We do not assume implied consent from continued browsing or pre-ticked checkboxes. Processing
              of workspace accounts occurs only after you actively submit registration details and confirm
              your one-time verification code (OTP). You may withdraw consent at any time with the same
              ease by signing out, deleting your workspace assets, or submitting a withdrawal and deletion
              request to our Grievance Officer / DPO at{" "}
              <a href="mailto:rajgalphade085@gmail.com" className="text-blue-600 dark:text-blue-400 underline">
                rajgalphade085@gmail.com
              </a>
              .
            </p>
          </section>

          <section className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#162032] p-6 sm:p-8 space-y-3 shadow-xs">
            <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-semibold text-sm font-mono uppercase tracking-wider">
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              3. Right to Access, Correction &amp; Erasure / &ldquo;Right to be Forgotten&rdquo; (GDPR Art. 15–17, 13(2)(b) · DPDPA Sec. 11–12, 5(1)(ii))
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              You have the statutory right to access your personal data, correct inaccurate information,
              and exercise your Right to Erasure (&ldquo;Right to be Forgotten&rdquo;) to delete your
              account and workspace audit data without undue delay:
            </p>
            <ul className="list-disc pl-5 text-sm text-slate-700 dark:text-slate-300 space-y-1.5">
              <li>
                <strong>Workspace Self-Service:</strong> Organization administrators can view and delete
                user accounts inside the <strong>Team</strong> workspace panel, immediately revoking access.
              </li>
              <li>
                <strong>Direct Erasure &amp; Correction Requests:</strong> Any user or Data Principal may
                email{" "}
                <a href="mailto:rajgalphade085@gmail.com" className="text-blue-600 dark:text-blue-400 underline">
                  rajgalphade085@gmail.com
                </a>{" "}
                with subject <em>&ldquo;Data Erasure / Correction Request&rdquo;</em> to permanently delete
                or update their account and associated workspace records. Confirmed requests are completed
                within 72 hours.
              </li>
            </ul>
          </section>

          <section className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#162032] p-6 sm:p-8 space-y-3 shadow-xs">
            <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-semibold text-sm font-mono uppercase tracking-wider">
              <Users className="w-4 h-4" aria-hidden="true" />
              4. Children&apos;s Privacy &amp; Verifiable Parental Consent (GDPR Art. 8 · DPDPA Sec. 9)
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              PrivGuard is designed for compliance, legal, and engineering professionals aged 18 years and
              older (and observes applicable GDPR Article 8 digital consent age thresholds of 13–16 in EU
              member states). We do not knowingly collect or process personal data from minors or children
              under 18 without verifiable parental or lawful guardian consent, and we strictly prohibit
              tracking, behavioral monitoring, or targeted advertising aimed at children. If you believe
              personal data of a minor was submitted without verifiable parental consent, contact{" "}
              <a href="mailto:rajgalphade085@gmail.com" className="text-blue-600 dark:text-blue-400 underline">
                rajgalphade085@gmail.com
              </a>{" "}
              for immediate erasure.
            </p>
          </section>

          <section className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#162032] p-6 sm:p-8 space-y-3 shadow-xs">
            <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-semibold text-sm font-mono uppercase tracking-wider">
              <Clock className="w-4 h-4" aria-hidden="true" />
              5. Data Retention &amp; Storage Limitation (GDPR Art. 5(1)(e), 13(2)(a) · DPDPA Sec. 8(7))
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              We do not store personal data indefinitely. Account records and workspace audits are
              retained only for as long as your workspace remains active to deliver compliance reports,
              with default policy artifact retention set to 30 days for raw uploads and 365 days for audit
              findings, and are erased promptly when you withdraw consent or request deletion unless
              retention is required by applicable law.
            </p>
          </section>

          <section className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#162032] p-6 sm:p-8 space-y-3 shadow-xs">
            <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-semibold text-sm font-mono uppercase tracking-wider">
              <Mail className="w-4 h-4" aria-hidden="true" />
              6. Sub-Processors, Security Safeguards &amp; Grievance / DPO Contact (GDPR Art. 13(1)(e), 33, 37 · DPDPA Sec. 8, 13)
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              We engage vetted infrastructure providers solely as Data Processors under HTTPS/TLS
              encryption in transit and database-level tenant isolation (Vercel for frontend delivery,
              Render for backend compute, Neon PostgreSQL for storage with Row-Level Security, SMTP email
              delivery for OTP verification, and optional Google Gemini API for policy analysis). In the
              event of a personal data breach, PrivGuard enforces a 72-hour notification workflow under
              GDPR Article 33 and DPDPA 2023 Section 8(6).
            </p>
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-[#FAF9F5] dark:bg-[#0F172A] p-4 text-sm space-y-1">
              <p className="font-semibold text-slate-900 dark:text-white">
                Data Protection Officer (DPO) &amp; Grievance Redressal Officer
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                Designation: Privacy &amp; Grievance Officer, PrivGuard Operations
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                Email:{" "}
                <a href="mailto:rajgalphade085@gmail.com" className="text-blue-600 dark:text-blue-400 font-medium underline">
                  rajgalphade085@gmail.com
                </a>
              </p>
            </div>
          </section>
        </article>
      </main>

      <footer className="border-t border-slate-200 dark:border-white/10 py-8 px-4 sm:px-6 text-xs font-mono text-slate-500">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <span>&copy; {new Date().getFullYear()} PrivGuard Operations</span>
          <div className="flex items-center gap-5">
            <Link href="/privacy" className="hover:text-slate-900 dark:hover:text-white underline">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-slate-900 dark:hover:text-white underline">
              Terms of Service
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
