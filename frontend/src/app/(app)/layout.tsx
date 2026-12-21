"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useUIStore } from "../../stores/uiStore";
import {
  LayoutDashboard,
  ShieldCheck,
  FileText,
  Globe,
  AlertCircle,
  Activity,
  CheckSquare,
  BarChart,
  Settings,
  Users,
  Search,
  Bell,
  HelpCircle,
  Menu,
  X,
  LogOut,
  Loader2
} from "lucide-react";
import { Toaster } from "sonner";
import { useEffect, useState } from "react";
import { authApi, AuthUser } from "@/api/auth";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { sidebarExpanded, setSidebarExpanded } = useUIStore();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeSearchIndex, setActiveSearchIndex] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authChecking, setAuthChecking] = useState(true);

  useEffect(() => {
    let active = true;
    const verifyAuth = async () => {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      if (!token) {
        router.replace("/login");
        return;
      }
      try {
        const user = await authApi.me();
        if (active) {
          setCurrentUser(user);
          setAuthChecking(false);
        }
      } catch {
        authApi.logout();
        if (active) {
          router.replace("/login");
        }
      }
    };
    verifyAuth();
    return () => {
      active = false;
    };
  }, [router]);

  const handleLogout = () => {
    authApi.logout();
    router.push("/login");
  };

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const syncMobileSidebar = (matches: boolean) => {
      if (matches) {
        setSidebarExpanded(false);
      }
    };
    syncMobileSidebar(mq.matches);
    const onChange = (e: MediaQueryListEvent) => syncMobileSidebar(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [pathname, setSidebarExpanded]);

  const navigation = [
    { name: "Overview", href: "/dashboard", icon: LayoutDashboard },
    { name: "Audits", href: "/audits", icon: ShieldCheck },
    { name: "Documents", href: "/documents", icon: FileText },
    { name: "Websites", href: "/websites", icon: Globe },
    { name: "Findings", href: "/findings", icon: AlertCircle },
    { name: "Evidence", href: "/evidence", icon: Activity },
    { name: "Remediation", href: "/remediation", icon: CheckSquare },
    { name: "Reports", href: "/reports", icon: BarChart },
  ];

  const adminNav = [
    { name: "Administration", href: "/settings", icon: Settings },
    { name: "Team", href: "/team", icon: Users },
  ];

  const isAdmin = Boolean(currentUser?.is_admin);
  const searchablePages = [...navigation, ...(isAdmin ? adminNav : [])];
  const filteredPages = searchablePages.filter((n) =>
    n.name.toLowerCase().includes(searchTerm.trim().toLowerCase()) ||
    n.href.toLowerCase().includes(searchTerm.trim().toLowerCase())
  );

  const closeSearchModal = () => {
    setSearchOpen(false);
    setSearchTerm("");
    setActiveSearchIndex(0);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setNotificationsOpen(false);
        setHelpOpen(false);
        setActiveSearchIndex(0);
        setSearchOpen((prev) => !prev);
        return;
      }
      if (e.key === "Escape") {
        closeSearchModal();
        setNotificationsOpen(false);
        setHelpOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] dark:bg-[#0F172A] bg-engineering-grid flex items-center justify-center transition-colors">
        <div className="flex flex-col items-center gap-3 text-slate-600 dark:text-slate-300">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 dark:text-blue-400" />
          <p className="font-mono text-xs uppercase tracking-wider font-medium">Verifying workspace session...</p>
        </div>
      </div>
    );
  }

  const displayOrg = currentUser?.organization_name || "Workspace";
  const displayEmail = currentUser?.email || "";

  return (
    <div className="flex h-screen print:h-auto overflow-hidden print:overflow-visible bg-[#FAF9F5] dark:bg-[#0F172A] bg-engineering-grid print:bg-none transition-colors">
      {/* Mobile Sidebar Overlay */}
      {sidebarExpanded && (
        <div 
          className="fixed inset-0 bg-slate-900/50 z-20 md:hidden print:hidden" 
          onClick={() => setSidebarExpanded(false)}
        />
      )}

      {/* Sidebar (Matches Architectural Grid Shell) */}
      <aside className={`print:hidden fixed md:static inset-y-0 left-0 z-30 transform ${sidebarExpanded ? "translate-x-0 w-64" : "-translate-x-full md:translate-x-0 md:w-16"} bg-[#FAF9F5]/95 dark:bg-[#0F172A]/95 bg-engineering-grid border-r border-slate-200 dark:border-slate-700/80 flex flex-col transition-all duration-200 ease-in-out`}>
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200 dark:border-slate-700/80 shrink-0 overflow-hidden">
          <Link href="/" className="flex items-center min-w-0">
            <div className="w-8 h-8 shrink-0 rounded-lg bg-blue-600 flex items-center justify-center mr-3 shadow-xs">
              <ShieldCheck className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
            {sidebarExpanded && (
              <div className="min-w-0">
                <span className="text-slate-900 dark:text-white font-bold tracking-tight text-sm whitespace-nowrap block">PrivGuard</span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 whitespace-nowrap block">DPDPA + GDPR</span>
              </div>
            )}
          </Link>
          {/* Mobile Close Button */}
          {sidebarExpanded && (
            <button 
              onClick={() => setSidebarExpanded(false)}
              className="md:hidden text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white p-1"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto py-6 px-3">
          <nav className="space-y-1" aria-label="Main Navigation">
            {navigation.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  prefetch={true}
                  onClick={() => {
                    if (window.innerWidth < 768) {
                      setSidebarExpanded(false);
                    }
                  }}
                  className={`flex items-center ${sidebarExpanded ? "px-3" : "justify-center"} py-2 text-sm font-medium rounded-lg transition-colors border-l-2 ${
                    isActive
                      ? "bg-white dark:bg-[#162032] text-slate-900 dark:text-white border-blue-600 dark:border-blue-400 shadow-2xs"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/70 dark:hover:bg-[#162032]/70 border-transparent"
                  }`}
                  title={!sidebarExpanded ? item.name : undefined}
                  aria-current={isActive ? "page" : undefined}
                >
                  <item.icon className={`${sidebarExpanded ? "mr-3" : ""} flex-shrink-0 h-4 w-4 ${isActive ? "text-blue-600 dark:text-blue-500" : "text-slate-400 dark:text-slate-500"}`} aria-hidden="true" />
                  {sidebarExpanded && <span className="whitespace-nowrap">{item.name}</span>}
                </Link>
              );
            })}
          </nav>

          {isAdmin && (
            <div className="mt-8">
              {sidebarExpanded && (
                <h3 className="px-3 text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2" id="workspace-headline">
                  Admin Controls
                </h3>
              )}
              <nav className="space-y-1" aria-labelledby="workspace-headline">
                {adminNav.map((item) => {
                  const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      prefetch={true}
                      onClick={() => {
                        if (window.innerWidth < 768) {
                          setSidebarExpanded(false);
                        }
                      }}
                      className={`flex items-center ${sidebarExpanded ? "px-3" : "justify-center"} py-2 text-sm font-medium rounded-lg transition-colors border-l-2 ${
                        isActive
                          ? "bg-white dark:bg-[#162032] text-slate-900 dark:text-white border-blue-600 dark:border-blue-400 shadow-2xs"
                          : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/70 dark:hover:bg-[#162032]/70 border-transparent"
                      }`}
                      title={!sidebarExpanded ? item.name : undefined}
                      aria-current={isActive ? "page" : undefined}
                    >
                      <item.icon className={`${sidebarExpanded ? "mr-3" : ""} flex-shrink-0 h-4 w-4 ${isActive ? "text-blue-600 dark:text-blue-500" : "text-slate-400 dark:text-slate-500"}`} aria-hidden="true" />
                      {sidebarExpanded && <span className="whitespace-nowrap">{item.name}</span>}
                    </Link>
                  );
                })}
              </nav>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-700/80 overflow-hidden shrink-0 space-y-3">
          <div className="flex items-center w-full">
            <div className="w-8 h-8 shrink-0 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-white font-medium text-xs" aria-hidden="true">
              {displayOrg.slice(0, 2).toUpperCase()}
            </div>
            {sidebarExpanded && (
              <div className="ml-3 flex-1 overflow-hidden">
                <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{displayOrg}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{displayEmail}</p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className={`w-full flex items-center ${sidebarExpanded ? "px-3" : "justify-center"} py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors`}
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className={`${sidebarExpanded ? "mr-2" : ""} h-4 w-4 shrink-0`} aria-hidden="true" />
            {sidebarExpanded && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden print:overflow-visible">
        {/* Header */}
        <header className="app-shell-header print:hidden h-16 bg-[#FAF9F5]/90 dark:bg-[#0F172A]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-700/80 flex items-center justify-between px-4 md:px-6 z-10 shrink-0">
          <div className="flex-1 flex items-center gap-3">
            <button 
              onClick={() => setSidebarExpanded(!sidebarExpanded)} 
              className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 transition-colors p-2 -ml-2 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              aria-expanded={sidebarExpanded}
              aria-label="Toggle sidebar"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <span className="hidden sm:inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#162032] text-slate-600 dark:text-slate-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
              Workspace · GDPR &amp; DPDPA 2023
            </span>
          </div>
          <div className="ml-4 flex items-center gap-2 md:gap-3 relative">
            <ThemeToggle className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800" />
            <button
              onClick={() => { setActiveSearchIndex(0); setSearchOpen(true); setNotificationsOpen(false); setHelpOpen(false); }}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Global search (Ctrl+K)"
              title="Jump to page (Ctrl+K)"
            >
              <Search className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              onClick={() => setNotificationsOpen((prev) => !prev)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 relative"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" aria-hidden="true" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-blue-600 rounded-full"></span>
            </button>
            <button
              onClick={() => { setHelpOpen(true); setNotificationsOpen(false); }}
              className="hidden sm:block text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Help"
            >
              <HelpCircle className="h-5 w-5" aria-hidden="true" />
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 top-12 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg dark:shadow-black/50 p-4 z-50 transition-colors">
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">Notifications</span>
                  <button onClick={() => setNotificationsOpen(false)} className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">Close</button>
                </div>
                <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  <div className="p-2.5 bg-slate-50 dark:bg-slate-800/70 rounded-lg border border-slate-100 dark:border-slate-700/60">
                    <p className="font-medium text-slate-800 dark:text-slate-100">System Ready</p>
                    <p className="text-slate-500 dark:text-slate-400 mt-0.5">Compliance engine is online for GDPR, DPDPA 2023, and Dark Pattern audits.</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Global Search Command Palette */}
        {searchOpen && (
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-start justify-center pt-20 sm:pt-24 p-4"
            onClick={closeSearchModal}
            role="dialog"
            aria-modal="true"
            aria-label="Jump to page"
          >
            <div
              className="bg-white dark:bg-[#162032] border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl dark:shadow-black/60 max-w-lg w-full overflow-hidden transition-colors"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2.5 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
                <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" aria-hidden="true" />
                <input
                  type="text"
                  autoFocus
                  placeholder="Jump to page (e.g. audits, findings, documents, reports)..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setActiveSearchIndex(0);
                  }}
                  onKeyDown={(e) => {
                    if (filteredPages.length === 0) return;
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      setActiveSearchIndex((idx) => (idx + 1) % filteredPages.length);
                    } else if (e.key === "ArrowUp") {
                      e.preventDefault();
                      setActiveSearchIndex((idx) => (idx - 1 + filteredPages.length) % filteredPages.length);
                    } else if (e.key === "Enter") {
                      e.preventDefault();
                      const chosen = filteredPages[activeSearchIndex] || filteredPages[0];
                      if (chosen) {
                        closeSearchModal();
                        router.push(chosen.href);
                      }
                    }
                  }}
                  className="flex-1 bg-transparent text-sm outline-none text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
                <button
                  type="button"
                  onClick={closeSearchModal}
                  className="px-2 py-0.5 rounded-md text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                >
                  Esc
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto sleek-scroll p-2 space-y-1">
                {filteredPages.length > 0 ? (
                  filteredPages.map((n, index) => {
                    const isHighlighted = index === activeSearchIndex;
                    const isCurrent = pathname === n.href || pathname.startsWith(n.href + "/");
                    return (
                      <button
                        key={n.href}
                        type="button"
                        onMouseEnter={() => setActiveSearchIndex(index)}
                        onClick={() => {
                          closeSearchModal();
                          router.push(n.href);
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-xl text-left transition-colors ${
                          isHighlighted
                            ? "bg-blue-50 dark:bg-blue-600/15 text-blue-700 dark:text-blue-300"
                            : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70"
                        }`}
                      >
                        <n.icon
                          className={`w-4 h-4 shrink-0 ${
                            isHighlighted ? "text-blue-600 dark:text-blue-400" : "text-slate-400 dark:text-slate-500"
                          }`}
                          aria-hidden="true"
                        />
                        <span className="font-medium truncate">{n.name}</span>
                        {isCurrent && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                            Current
                          </span>
                        )}
                        <span
                          className={`ml-auto text-xs font-mono shrink-0 ${
                            isHighlighted ? "text-blue-600/80 dark:text-blue-300/80" : "text-slate-400 dark:text-slate-500"
                          }`}
                        >
                          {n.href}
                        </span>
                      </button>
                    );
                  })
                ) : (
                  <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    No matching workspace pages for &ldquo;{searchTerm}&rdquo;.
                  </div>
                )}
              </div>
              <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>Use ↑ ↓ and Enter to navigate</span>
                <span className="font-mono">Ctrl+K</span>
              </div>
            </div>
          </div>
        )}

        {/* Help Modal */}
        {helpOpen && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4" onClick={() => setHelpOpen(false)}>
            <div className="bg-white dark:bg-[#162032] border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl dark:shadow-black/60 max-w-md w-full p-6 space-y-4 transition-colors" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">PrivGuard Quick Guide</h3>
                <button onClick={() => setHelpOpen(false)} aria-label="Close help modal" className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
                <li><strong className="text-slate-900 dark:text-white">New Audit:</strong> Scan any public URL, upload a policy PDF, or paste legal text for GDPR, DPDPA 2023, and Dark Pattern evaluation.</li>
                <li><strong className="text-slate-900 dark:text-white">Policy Evidence:</strong> Inspect exact extracted clauses linked to each finding.</li>
                <li><strong className="text-slate-900 dark:text-white">Remediation Workflows:</strong> Track compliance gaps from Open to In Progress to Resolved.</li>
                <li><strong className="text-slate-900 dark:text-white">Reports:</strong> Export an executive compliance summary to PDF.</li>
              </ul>
              <div className="flex justify-end pt-2">
                <button onClick={() => setHelpOpen(false)} className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors">Got it</button>
              </div>
            </div>
          </div>
        )}

        {/* Main scrollable area (Inherits Architectural Grid Canvas) */}
        <main className="app-shell-main flex-1 overflow-y-auto print:overflow-visible bg-[#FAF9F5] dark:bg-[#0F172A] bg-engineering-grid print:bg-white transition-colors" id="main-content" tabIndex={-1}>
          {children}
        </main>
      </div>
      <Toaster position="top-right" richColors />
    </div>
  );
}
