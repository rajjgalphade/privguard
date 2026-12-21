"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  ShieldAlert,
  Activity,
  FileText,
  Globe,
  Search,
  CheckSquare,
  BarChart3,
  Users,
  ChevronDown,
  Menu,
  X,
  Layers,
  Zap,
  Check,
  Minus,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { QuickReadinessChecker } from "@/components/QuickReadinessChecker";

type WorkflowTab = "crawl" | "analyze" | "evidence" | "remediate";

interface DomainSpec {
  id: string;
  title: string;
  statute: string;
  stripe: string;
  tag: string;
  detail: string;
}

const DOMAIN_SPECS: DomainSpec[] = [
  {
    id: "consent",
    title: "Explicit Consent & Unbundled Opt-In",
    statute: "DPDPA Sec. 6 · GDPR Art. 7",
    stripe: "border-l-emerald-500",
    tag: "Core Check",
    detail: "Detects implied browsing consent, pre-ticked boxes, and bundled terms across sign-up & cookie banners.",
  },
  {
    id: "withdrawal",
    title: "Withdrawal Parity & Dark Patterns",
    statute: "DPDPA Sec. 6(4) · GDPR Art. 7(3)",
    stripe: "border-l-rose-500",
    tag: "UX Audit",
    detail: "Flags asymmetric opt-out flows, hidden preference controls, forced continuity, and deceptive wording.",
  },
  {
    id: "notice",
    title: "Itemized Notice & Purpose Disclosure",
    statute: "DPDPA Sec. 5 · Rule 3 · GDPR Art. 13",
    stripe: "border-l-blue-500",
    tag: "Notice",
    detail: "Verifies standalone notices list personal data categories, lawful bases, retention limits, and third parties.",
  },
  {
    id: "grievance",
    title: "Grievance Officer / DPO Contact",
    statute: "DPDPA Sec. 13 & Sec. 10 · GDPR Art. 37",
    stripe: "border-l-amber-500",
    tag: "Governance",
    detail: "Confirms published Data Protection / Grievance Redressal Officer identity, email, and SLA timelines.",
  },
  {
    id: "dsr",
    title: "Data Principal / Subject Rights",
    statute: "DPDPA Sec. 11–12 · GDPR Art. 15–17",
    stripe: "border-l-indigo-500",
    tag: "Rights",
    detail: "Checks explicit disclosures for access, correction, updating, portability, and verifiable erasure.",
  },
  {
    id: "breach",
    title: "Security Safeguards & 72h Breach SLA",
    statute: "DPDPA Sec. 8(6) · GDPR Art. 33",
    stripe: "border-l-violet-500",
    tag: "Up to ₹250 Cr",
    detail: "Evaluates technical safeguard commitments and mandatory breach reporting disclosures.",
  },
];

const MODULES = [
  {
    num: "01",
    title: "Policy & Website Audits",
    description: "Scan live URLs, uploaded PDFs, or draft legal text for GDPR, DPDPA 2023, and dark-pattern gaps.",
    href: "/audits/new",
    icon: Zap,
    tag: "URL · PDF · TEXT",
  },
  {
    num: "02",
    title: "Policy Document Library",
    description: "Upload privacy notices and inspect indexed disclosures across retention, transfer, and rights clauses.",
    href: "/documents",
    icon: FileText,
    tag: "DOCUMENT VAULT",
  },
  {
    num: "03",
    title: "Domain Monitoring",
    description: "Track audited web properties over time, monitor posture changes, and trigger instant rescans.",
    href: "/websites",
    icon: Globe,
    tag: "WEB ASSETS",
  },
  {
    num: "04",
    title: "Regulatory Findings",
    description: "Filter flagged GDPR Articles, DPDPA 2023 Sections, and UX risks by severity and framework.",
    href: "/findings",
    icon: ShieldAlert,
    tag: "GDPR · DPDPA",
  },
  {
    num: "05",
    title: "Policy Evidence",
    description: "Inspect the exact quoted clause, source URL, and statutory requirement behind every finding.",
    href: " /evidence".trim(),
    icon: Search,
    tag: "CLAUSE PROOF",
  },
  {
    num: "06",
    title: "Remediation Workflows",
    description: "Move gaps cleanly from Open to In Progress to Resolved with concrete developer & policy guidance.",
    href: "/remediation",
    icon: CheckSquare,
    tag: "GAP CLOSURE",
  },
  {
    num: "07",
    title: "Executive Reports",
    description: "Generate board-ready compliance summaries and export clean PDF audit reports in one click.",
    href: "/reports",
    icon: BarChart3,
    tag: "PDF EXPORT",
  },
  {
    num: "08",
    title: "Compliance Posture",
    description: "Monitor overall scorecards, framework readiness bars, and severity trends in one overview.",
    href: "/dashboard",
    icon: Activity,
    tag: "OVERVIEW",
  },
  {
    num: "09",
    title: "Access & Role Governance",
    description: "Enforce verified email access, tenant-isolated workspaces, and administrative controls.",
    href: "/team",
    icon: Users,
    tag: "WORKSPACE RBAC",
  },
];

const FAQS = [
  {
    num: "Q 01",
    q: "What privacy regulations and guidelines does PrivGuard evaluate?",
    a: "PrivGuard evaluates privacy policies, web disclosures, and consent flows against EU GDPR (2016/679), India's Digital Personal Data Protection Act (DPDPA) 2023, and deceptive UX dark-pattern guidelines such as forced action, trick wording, and obstructive opt-out flows.",
  },
  {
    num: "Q 02",
    q: "How are compliance findings cited and verified?",
    a: "Every flagged issue identifies the specific GDPR Article or DPDPA 2023 Section, explains what the law states, describes why the policy was flagged, and attaches the exact quoted clause or missing disclosure along with remediation steps.",
  },
  {
    num: "Q 03",
    q: "Can teams audit both live websites and PDF policy drafts?",
    a: "Yes. You can run an instant 60-second readiness self-check on this page, or sign in to scan a live public URL, upload a PDF/TXT policy document prior to publication, or paste raw legal text directly inside New Audit.",
  },
  {
    num: "Q 04",
    q: "How do legal and engineering teams collaborate on fixes?",
    a: "Compliance analysts verify cited clauses and legal provisions, while product and engineering owners track remediation tasks across Open, In Progress, and Resolved stages with clear fix instructions.",
  },
  {
    num: "Q 05",
    q: "What security safeguards protect URL scanning and user accounts?",
    a: "URL audits validate targets against private network and metadata IP ranges before fetching, while user accounts enforce verified email access, cryptographic password hashing, and workspace-level isolation.",
  },
  {
    num: "Q 06",
    q: "How do I start scanning my organization's website or policy?",
    a: "Select Start Full Audit to register with a verified email address. Once verified, you enter your private workspace where all scanned assets, reports, and findings stay isolated to your organization.",
  },
];

export default function LandingPage() {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDomain, setActiveDomain] = useState<DomainSpec>(DOMAIN_SPECS[0]);
  const [workflowTab, setWorkflowTab] = useState<WorkflowTab>("crawl");
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("keydown", handleKey);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <div className="min-h-screen overflow-x-clip bg-[#FAF9F5] dark:bg-[#0F172A] bg-engineering-grid text-slate-900 dark:text-slate-100 flex flex-col font-sans selection:bg-blue-500/20 dark:selection:bg-blue-500/30 transition-colors">
      {/* Sticky Precision Header */}
      <header className="sticky top-0 z-50 border-b border-slate-200 dark:border-slate-700/80 bg-[#FAF9F5]/90 dark:bg-[#0F172A]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shadow-xs">
                <ShieldCheck className="text-white w-5 h-5" aria-hidden="true" />
              </div>
              <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white">PrivGuard</span>
            </Link>
            <span className="hidden sm:inline-flex items-center font-mono px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10">
              GDPR · DPDPA 2023
            </span>
          </div>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#checker" className="hover:text-slate-900 dark:hover:text-white transition-colors">Readiness Checker</a>
            <a href="#platform" className="hover:text-slate-900 dark:hover:text-white transition-colors">Method</a>
            <a href="#faq" className="hover:text-slate-900 dark:hover:text-white transition-colors">FAQ</a>

            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                aria-expanded={dropdownOpen}
                aria-controls="header-modules-menu"
                onClick={() => setDropdownOpen((o) => !o)}
                className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white transition-colors py-1"
              >
                Capabilities
                <ChevronDown className={`w-4 h-4 transition-transform ${dropdownOpen ? "rotate-180" : ""}`} aria-hidden="true" />
              </button>

              {dropdownOpen && (
                <div
                  id="header-modules-menu"
                  className="absolute left-0 top-10 w-72 bg-white dark:bg-[#162032] border border-slate-200 dark:border-slate-700/80 rounded-xl shadow-2xl p-2 space-y-1 z-50"
                >
                  {[
                    { name: "Policy & Website Audits", sub: "Scan URLs, PDFs & legal text", href: "/audits/new" },
                    { name: "Regulatory Findings", sub: "GDPR & DPDPA 2023 citations", href: "/findings" },
                    { name: "Policy Evidence", sub: "Clause-level source proof", href: "/evidence" },
                    { name: "Remediation Workflows", sub: "Track & resolve compliance gaps", href: "/remediation" },
                    { name: "Executive Reports", sub: "Export PDF audit summaries", href: "/reports" },
                  ].map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setDropdownOpen(false)}
                      className="block px-3 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
                    >
                      <div className="text-sm font-medium text-slate-900 dark:text-white">{item.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{item.sub}</div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <ThemeToggle className="text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10" />
            <Link
              href="/login"
              className="hidden sm:inline-flex text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors px-3 py-1.5"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold bg-blue-600 text-white px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg hover:bg-blue-500 transition-colors shadow-xs whitespace-nowrap"
            >
              <span className="sm:hidden">Get Started</span>
              <span className="hidden sm:inline">Start Full Audit</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-slate-700/80 bg-[#FAF9F5] dark:bg-[#162032] px-4 py-4 space-y-2">
            <a href="#checker" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5">Readiness Checker</a>
            <a href="#modules" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5">Capabilities</a>
            <a href="#platform" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5">Method</a>
            <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5">FAQ</a>
            <Link href="/login" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-semibold text-blue-600 dark:text-blue-400 hover:bg-slate-100 dark:hover:bg-white/5">
              Sign In
            </Link>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Asymmetric Architectural Hero */}
        <section className="relative py-12 sm:py-16 lg:py-20 lg:min-h-[calc(100vh-4rem)] flex items-center">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Editorial Column */}
            <div className="lg:col-span-6 min-w-0 space-y-6">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#162032] text-slate-700 dark:text-slate-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                DPDPA 2023 + EU GDPR · EVIDENCE-BACKED AUDIT
              </div>

              <h1 className="text-4xl sm:text-5xl xl:text-[54px] font-bold tracking-tight text-slate-900 dark:text-white leading-[1.08]">
                DPDP Act &amp; GDPR Compliance{" "}
                <span className="inline-block text-blue-600 dark:text-blue-400">
                  Made Clear.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                Run an instant <strong className="text-slate-900 dark:text-white font-semibold">60-second readiness test</strong> below, or audit live URLs, uploaded PDFs, and policy drafts mapped directly to{" "}
                <strong className="text-slate-900 dark:text-white font-semibold">DPDPA 2023 Sections</strong>,{" "}
                <strong className="text-slate-900 dark:text-white font-semibold">GDPR Articles</strong>, and{" "}
                <strong className="text-slate-900 dark:text-white font-semibold">Dark Patterns</strong>.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <a
                  href="#checker"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-500 transition-colors shadow-xs text-sm sm:text-base"
                >
                  Run 60-Sec Readiness Check
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-white dark:bg-[#162032] border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-semibold rounded-lg hover:bg-slate-50 dark:hover:bg-[#1E293B] transition-colors text-sm sm:text-base"
                >
                  Scan Website / PDF
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  Browser Quick Check
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  Clause-Level Proof
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  Board-Ready PDF
                </span>
              </div>
            </div>

            {/* Right Interactive Architectural Schematic */}
            <div className="lg:col-span-6 min-w-0">
              <div className="rounded-xl border border-slate-300 dark:border-slate-700/80 bg-white dark:bg-[#162032] shadow-sm overflow-hidden">
                <div className="px-4 sm:px-5 py-3 border-b border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#1E293B] flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200 truncate">
                    <span className="hidden sm:inline">DPDPA 2023 · </span>6 STATUTORY DOMAINS<span className="hidden sm:inline"> · GDPR</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 shrink-0">
                    Active Coverage
                  </span>
                </div>

                <div className="p-3 sm:p-4 space-y-2">
                  {DOMAIN_SPECS.map((domain) => {
                    const active = activeDomain.id === domain.id;
                    return (
                      <button
                        key={domain.id}
                        type="button"
                        onClick={() => setActiveDomain(domain)}
                        className={`w-full text-left px-3.5 py-2.5 rounded-lg border border-l-4 transition-all flex items-center justify-between gap-3 ${domain.stripe} ${
                          active
                            ? "bg-slate-100/90 dark:bg-[#1E293B] border-slate-300 dark:border-slate-600"
                            : "bg-[#FAF9F5]/80 dark:bg-[#0F172A]/70 border-slate-200/80 dark:border-slate-700/60 hover:bg-slate-50 dark:hover:bg-[#1E293B]/60"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {domain.title}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {domain.statute}
                          </div>
                        </div>
                        <span className="font-mono text-[10px] px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#162032] text-slate-600 dark:text-slate-300 shrink-0">
                          {domain.tag}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Live Domain Detail Bar */}
                <div className="px-4 sm:px-5 py-3.5 border-t border-slate-200 dark:border-slate-700/80 bg-slate-50/90 dark:bg-[#1E293B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-blue-600 dark:text-blue-400 font-semibold">
                      Inspecting: {activeDomain.statute}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                      {activeDomain.detail}
                    </p>
                  </div>
                  <Link
                    href="/audits/new"
                    className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                  >
                    Audit Domain
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 01 · Interactive 60-Second DPDP & GDPR Readiness Checker */}
        <section id="checker" className="py-16 sm:py-20 border-t border-slate-200/80 dark:border-white/[0.07] scroll-mt-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="space-y-3">
              <div className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-600 dark:text-blue-400">
                01 · Self-Assessment Tool
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                Check Your DPDP &amp; GDPR Readiness
              </h2>
              <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base max-w-2xl">
                Answer six statutory checks mapped to DPDPA 2023 and EU GDPR. Runs directly in your browser with zero sign-up required.
              </p>
            </div>

            <QuickReadinessChecker />
          </div>
        </section>

        {/* 02 · Architectural Capabilities Grid */}
        <section id="modules" className="py-16 sm:py-20 border-t border-slate-200/80 dark:border-white/[0.07] scroll-mt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <div className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-600 dark:text-blue-400">
                  02 · Complete Platform
                </div>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                  One Governance Suite Across Every Obligation
                </h2>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md">
                From live website crawling and PDF notice indexing to clause-level proof and board-ready exports.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-slate-200 dark:bg-slate-700/80 border border-slate-200 dark:border-slate-700/80 rounded-xl overflow-hidden">
              {MODULES.map((mod) => (
                <Link
                  key={mod.href}
                  href={mod.href}
                  className="group bg-white dark:bg-[#162032] hover:bg-slate-50 dark:hover:bg-[#1E293B] p-6 transition-colors flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-xs text-slate-400 dark:text-slate-500 font-semibold">
                        {mod.num}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-600 dark:text-slate-300">
                        {mod.tag}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg border border-slate-200 dark:border-white/10 bg-[#FAF9F5] dark:bg-slate-900 flex items-center justify-center text-blue-600 dark:text-blue-400 group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-600 transition-colors shrink-0">
                        <mod.icon className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                        {mod.title}
                      </h3>
                    </div>

                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {mod.description}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                    <span>Open module</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 03 · Comparison & Interactive Workflow Method */}
        <section id="platform" className="py-16 sm:py-20 border-t border-slate-200/80 dark:border-white/[0.07] scroll-mt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-16">
            {/* Usual Way vs. PrivGuard Comparison */}
            <div className="space-y-6">
              <div className="space-y-2 max-w-2xl">
                <div className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-600 dark:text-blue-400">
                  03 · Why PrivGuard
                </div>
                <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Built to Replace Fragmented Privacy Reviews
                </h2>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 border border-slate-200 dark:border-slate-700/80 rounded-xl overflow-hidden">
                <div className="bg-white dark:bg-[#162032] p-6 sm:p-8 space-y-4 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-700/80 border-l-4 border-l-slate-300 dark:border-l-slate-600">
                  <div className="font-mono text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">
                    The Usual Way · Manual &amp; Siloed
                  </div>
                  <ul className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
                    {[
                      "Generic AI prompts without exact GDPR Article or DPDPA Section numbers",
                      "Separate spreadsheets for cookie UX checks, PDF drafts, and DPO contacts",
                      "No source-clause provenance when legal counsel asks why a policy failed",
                      "Broken print dialogs or static compliance scores with zero fix workflow",
                    ].map((line) => (
                      <li key={line} className="flex items-start gap-2.5">
                        <Minus className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-emerald-50/40 dark:bg-[#1E293B] text-slate-900 dark:text-slate-100 p-6 sm:p-8 space-y-4 border-l-4 border-l-emerald-500">
                  <div className="font-mono text-xs uppercase tracking-wider text-emerald-700 dark:text-emerald-400 font-semibold">
                    The PrivGuard Way · Unified Evidence Ledger
                  </div>
                  <ul className="space-y-3 text-sm text-slate-700 dark:text-slate-200">
                    {[
                      "Dual statutory mapping: every finding cites both EU GDPR and India DPDPA 2023",
                      "Inspect live websites, PDF documents, and pasted text drafts in one workspace",
                      "Quoted policy evidence + legal requirement side-by-side for fast review",
                      "Tracked Open -> In Progress -> Resolved workflow and instant PDF export",
                    ].map((line) => (
                      <li key={line} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Interactive 4-Stage Audit Pipeline */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-5 min-w-0 space-y-5">
                <div className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-600 dark:text-blue-400">
                  Method · Four Auditable Stages
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Transparent From Scan to Verification
                </h3>
                <div className="space-y-2">
                  {(
                    [
                      { id: "crawl", step: "01", title: "Website, PDF & Text Ingestion", desc: "Validate public URLs, upload PDFs, or paste legal drafts." },
                      { id: "analyze", step: "02", title: "Dual-Framework Evaluation", desc: "Evaluate against GDPR Articles, DPDPA 2023 Sections & Dark Patterns." },
                      { id: "evidence", step: "03", title: "Clause-Level Proof", desc: "Attach exact quoted text and statutory obligations per finding." },
                      { id: "remediate", step: "04", title: "Guided Remediation & Export", desc: "Track closure across engineering and export clean PDF reports." },
                    ] as const
                  ).map((item) => {
                    const active = workflowTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setWorkflowTab(item.id)}
                        className={`w-full text-left p-4 rounded-lg border transition-all flex items-start gap-3.5 ${
                          active
                            ? "bg-white dark:bg-[#162032] border-blue-600 dark:border-blue-400 shadow-xs"
                            : "bg-white/70 dark:bg-[#162032]/50 border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600"
                        }`}
                      >
                        <span
                          className={`font-mono text-xs font-bold px-2 py-0.5 rounded shrink-0 ${
                            active
                              ? "bg-blue-600 text-white"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                          }`}
                        >
                          {item.step}
                        </span>
                        <div>
                          <div className="font-semibold text-sm text-slate-900 dark:text-white">{item.title}</div>
                          <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{item.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-7 min-w-0">
                <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#162032] text-slate-900 dark:text-slate-100 p-6 sm:p-8 shadow-xs">
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700/80 pb-4 mb-6">
                    <div className="flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                      <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                      <span>
                        {workflowTab === "crawl" && "STAGE 01 · ASSET & DOCUMENT DISCOVERY"}
                        {workflowTab === "analyze" && "STAGE 02 · REGULATORY EVALUATION"}
                        {workflowTab === "evidence" && "STAGE 03 · CLAUSE PROVENANCE"}
                        {workflowTab === "remediate" && "STAGE 04 · REMEDIATION TRACKING"}
                      </span>
                    </div>
                    <Link
                      href={
                        workflowTab === "crawl"
                          ? "/audits/new"
                          : workflowTab === "analyze"
                          ? "/findings"
                          : workflowTab === "evidence"
                          ? "/evidence"
                          : "/remediation"
                      }
                      className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      <span>Open workspace</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>

                  {workflowTab === "crawl" && (
                    <div className="space-y-4">
                      <div className="p-4 rounded-lg bg-[#FAF9F5] dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 font-mono text-xs space-y-2">
                        <div className="text-emerald-700 dark:text-emerald-400">[OK] Target URL validated against private/metadata IP ranges</div>
                        <div className="text-blue-700 dark:text-blue-300">[EXTRACT] Privacy notice links &amp; cookie consent controls parsed</div>
                        <div className="text-slate-600 dark:text-slate-300">[INDEX] Policy clauses normalized for GDPR &amp; DPDPA 2023 review</div>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-300">
                        Supports live public website URLs, uploaded PDF/TXT documents, and pre-release policy drafts.
                      </p>
                    </div>
                  )}

                  {workflowTab === "analyze" && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="p-4 rounded-lg bg-[#FAF9F5] dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700">
                          <div className="font-mono text-xs text-blue-600 dark:text-blue-300 font-semibold">GDPR</div>
                          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">Art. 5–37</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Consent, retention &amp; rights</div>
                        </div>
                        <div className="p-4 rounded-lg bg-[#FAF9F5] dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700">
                          <div className="font-mono text-xs text-amber-600 dark:text-amber-300 font-semibold">DPDPA 2023</div>
                          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">Sec. 4–13</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Notice, children &amp; grievance</div>
                        </div>
                        <div className="p-4 rounded-lg bg-[#FAF9F5] dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700">
                          <div className="font-mono text-xs text-violet-600 dark:text-violet-300 font-semibold">Dark Patterns</div>
                          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">UX Audit</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Forced action &amp; trick terms</div>
                        </div>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-300">
                        Evaluates each framework independently so teams see exact statutory gaps per jurisdiction.
                      </p>
                    </div>
                  )}

                  {workflowTab === "evidence" && (
                    <div className="space-y-4">
                      <div className="p-4 rounded-lg bg-[#FAF9F5] dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30">
                            HIGH · 96% CONFIDENCE
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">DPDPA Sec. 6(4) · GDPR Art. 7(3)</span>
                        </div>
                        <blockquote className="text-xs font-mono text-slate-700 dark:text-slate-200 border-l-2 border-blue-600 pl-3 py-1">
                          &ldquo;To opt-out, send a physical letter to our mailing address...&rdquo;
                        </blockquote>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Legal requirement: Withdrawing consent must be as straightforward as granting consent.
                        </p>
                      </div>
                    </div>
                  )}

                  {workflowTab === "remediate" && (
                    <div className="space-y-4">
                      <div className="p-4 rounded-lg bg-[#FAF9F5] dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-900 dark:text-white">Actionable Remediation Plan</span>
                          <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-medium">
                            REVIEW WORKFLOW
                          </span>
                        </div>
                        <ol className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 list-decimal pl-4">
                          <li>Provide a direct online consent withdrawal control matching sign-up ease.</li>
                          <li>Publish dedicated Data Protection / Grievance Redressal Officer contact details.</li>
                          <li>Re-scan the updated policy or site and export a clean PDF report.</li>
                        </ol>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 04 · Straight Answers FAQ Ledger */}
        <section id="faq" aria-labelledby="faq-heading" className="py-16 sm:py-20 border-t border-slate-200/80 dark:border-white/[0.07] scroll-mt-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-10">
            <div className="space-y-2">
              <div className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-600 dark:text-blue-400">
                04 · Straight Answers
              </div>
              <h2 id="faq-heading" className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="border-t border-slate-200 dark:border-white/10 divide-y divide-slate-200 dark:divide-white/10">
              {FAQS.map((item) => (
                <details key={item.q} className="faq-item group py-4">
                  <summary className="flex items-center justify-between gap-4 cursor-pointer list-none select-none">
                    <div className="flex items-baseline gap-4 min-w-0">
                      <span className="font-mono text-xs text-slate-400 dark:text-slate-500 shrink-0">
                        {item.num}
                      </span>
                      <span className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                        {item.q}
                      </span>
                    </div>
                    <ChevronDown className="faq-chevron w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                  </summary>
                  <div className="pt-3 pl-12 pr-6 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.a}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Pre-Footer Architectural CTA */}
        <section className="py-16 sm:py-20 px-4 sm:px-6 border-t border-slate-200/80 dark:border-white/[0.07]">
          <div className="max-w-5xl mx-auto rounded-xl border border-slate-300 dark:border-slate-700/80 bg-white dark:bg-[#162032] px-6 py-10 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8 shadow-xs">
            <div className="space-y-3 max-w-xl">
              <div className="font-mono text-xs uppercase tracking-wider text-emerald-700 dark:text-emerald-400 font-semibold">
                Verified Governance · Instant Audit
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                Ready for defensible GDPR &amp; DPDPA 2023 compliance?
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
                Scan a live website, PDF privacy notice, or legal draft and export statutory evidence in minutes.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-500 transition-colors text-sm"
              >
                Get Started Free
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center justify-center px-6 py-3.5 bg-[#FAF9F5] dark:bg-[#1E293B] border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-white font-semibold rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors text-sm"
              >
                Sign In
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* 3-Column Architectural Footer */}
      <footer className="border-t border-slate-200 dark:border-white/10 py-14 text-slate-600 dark:text-slate-400 text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-white" aria-hidden="true" />
              </div>
              <span className="font-bold text-slate-900 dark:text-white tracking-tight text-base">PrivGuard</span>
            </div>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed max-w-sm">
              Continuous privacy compliance and dark-pattern auditing platform built for evidence-backed regulatory governance.
            </p>
            <p className="font-mono text-[11px] text-slate-500">
              Automated compliance assessments assist privacy reviews and do not constitute formal legal advice.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-200">Core Workspace</h3>
            <ul className="space-y-2">
              <li><Link href="/dashboard" className="hover:text-slate-900 dark:hover:text-white transition-colors">Compliance Posture</Link></li>
              <li><Link href="/audits/new" className="hover:text-slate-900 dark:hover:text-white transition-colors">New Privacy Audit</Link></li>
              <li><Link href="/findings" className="hover:text-slate-900 dark:hover:text-white transition-colors">Regulatory Findings</Link></li>
              <li><Link href="/evidence" className="hover:text-slate-900 dark:hover:text-white transition-colors">Policy Evidence</Link></li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-200">Governance &amp; Export</h3>
            <ul className="space-y-2">
              <li><Link href="/documents" className="hover:text-slate-900 dark:hover:text-white transition-colors">Policy Document Library</Link></li>
              <li><Link href="/websites" className="hover:text-slate-900 dark:hover:text-white transition-colors">Domain Monitoring</Link></li>
              <li><Link href="/remediation" className="hover:text-slate-900 dark:hover:text-white transition-colors">Remediation Workflows</Link></li>
              <li><Link href="/reports" className="hover:text-slate-900 dark:hover:text-white transition-colors">Executive Reports</Link></li>
            </ul>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-12 pt-8 border-t border-slate-200/80 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-xs text-slate-500">
          <span>&copy; {new Date().getFullYear()} PrivGuard. All rights reserved.</span>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/privacy" className="hover:text-slate-900 dark:hover:text-white underline underline-offset-4 transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-slate-900 dark:hover:text-white underline underline-offset-4 transition-colors">
              Terms of Service
            </Link>
            <span>EU GDPR · DPDPA 2023 · DARK PATTERN GUIDELINES</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
