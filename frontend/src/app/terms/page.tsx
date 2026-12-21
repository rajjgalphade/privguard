import React from "react";
import Link from "next/link";
import { ShieldCheck, ArrowLeft } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

export const metadata = {
  title: "Terms of Service | PrivGuard",
  description:
    "PrivGuard Terms of Service governing compliance auditing across GDPR, DPDPA 2023, and UX dark patterns.",
};

export default function TermsOfServicePage() {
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
        <article className="max-w-4xl mx-auto space-y-6">
          <div className="space-y-3 border-b border-slate-200 dark:border-slate-700/80 pb-6">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider px-3 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#162032] text-slate-700 dark:text-slate-200">
              Platform Terms · Acceptable Use
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
              Terms of Service
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Effective Date: December 21, 2026
            </p>
          </div>

          <section className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#162032] p-6 sm:p-8 space-y-2.5 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              1. Scope of Compliance Analysis
            </h2>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              PrivGuard provides automated technical and policy auditing across EU GDPR, India DPDPA 2023,
              and UX dark-pattern heuristics to support compliance reviews. Findings and reports assist
              human legal and security teams and do not constitute formal legal advice.
            </p>
          </section>

          <section className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#162032] p-6 sm:p-8 space-y-2.5 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              2. Authorized Scanning &amp; Fair Use
            </h2>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              You may submit only public URLs, documents you own or are authorized to evaluate, and
              policy drafts for lawful compliance assessment. Attempting to probe private networks,
              cloud metadata services, or bypass security controls is strictly prohibited.
            </p>
          </section>

          <section className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#162032] p-6 sm:p-8 space-y-2.5 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              3. Statutory Rights &amp; Account Termination
            </h2>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              Nothing in these Terms asks you to waive any non-waivable statutory privacy right under GDPR,
              DPDPA 2023, or applicable law. You may cancel or delete your workspace and request erasure
              of stored personal data at any time by contacting{" "}
              <a href="mailto:rajgalphade085@gmail.com" className="text-blue-600 dark:text-blue-400 underline">
                rajgalphade085@gmail.com
              </a>
              . Please also review our{" "}
              <Link href="/privacy" className="text-blue-600 dark:text-blue-400 underline">
                Privacy Policy
              </Link>
              .
            </p>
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
