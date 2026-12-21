"use client";

import React, { useEffect, useState } from "react";
import { Shield, Trash2, CheckCircle2, Clock, RefreshCw, Database, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { authApi, RegisteredUserRecord } from "@/api/auth";
import { PageHeader } from "@/components/ui/PageHeader";

export default function TeamPage() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [users, setUsers] = useState<RegisteredUserRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const list = await authApi.getAdminUsers();
      setUsers(list);
    } catch {
      toast.error("Failed to load registered users.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    try {
      const userRaw = localStorage.getItem("privguard_user");
      const adminFlag = userRaw ? Boolean(JSON.parse(userRaw).is_admin) : false;
      setIsAdmin(adminFlag);
      if (adminFlag) {
        loadUsers();
      } else {
        setIsLoading(false);
      }
    } catch {
      setIsAdmin(false);
      setIsLoading(false);
    }
  }, []);

  const handleDeleteUser = async (userId: string, email: string) => {
    try {
      await authApi.deleteAdminUser(userId);
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      toast.success(`Removed account ${email}.`);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Could not remove user.");
    }
  };

  if (isAdmin === false) {
    return (
      <div className="p-8 max-w-xl mx-auto mt-12 bg-white border border-slate-200 rounded-xl text-center space-y-3 shadow-sm">
        <Shield className="w-8 h-8 text-amber-500 mx-auto" />
        <h2 className="text-lg font-semibold text-slate-900">Administrator Access Required</h2>
        <p className="text-sm text-slate-500">Registered user directory and role management are restricted to workspace administrators.</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-6xl mx-auto space-y-6 md:space-y-8">
      <PageHeader
        eyebrow="Admin · Directory & Access"
        title="Registered Users & Team"
        description="Live database directory of verified public signups and administrator accounts."
        action={
          <button
            onClick={loadUsers}
            disabled={isLoading}
            className="inline-flex items-center px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors text-sm font-medium shrink-0 shadow-xs disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
            Refresh Directory
          </button>
        }
      />

      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-start gap-3 text-xs text-slate-700">
        <Database className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold text-slate-900">Credential &amp; Access Governance</p>
          <p>
            Verified account profiles, workspace assignments, and roles are stored securely in the application database. Passwords are protected via one-way cryptographic hashing and are never readable in plaintext.
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-6 py-3 font-medium">Email</th>
                <th className="px-6 py-3 font-medium">Workspace</th>
                <th className="px-6 py-3 font-medium">Role</th>
                <th className="px-6 py-3 font-medium">Verification</th>
                <th className="px-6 py-3 font-medium">Created</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-500">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-600" />
                    Loading registered users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-500">No registered accounts found.</td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4 font-medium text-slate-900">{u.email}</td>
                    <td className="px-6 py-4 text-slate-700">{u.organization_name}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded text-xs font-medium">
                        {u.role === "Admin" && <Shield className="w-3 h-3 mr-1 text-blue-600" />}
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {u.is_verified ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
                          <CheckCircle2 className="w-3 h-3" /> Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
                          <Clock className="w-3 h-3" /> Pending OTP
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500">
                      {u.created_at ? new Date(u.created_at).toLocaleDateString() : "—"}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {u.role !== "Admin" ? (
                        <button
                          onClick={() => handleDeleteUser(u.id, u.email)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-800 px-2 py-1 rounded hover:bg-rose-50 transition-colors"
                          aria-label={`Remove ${u.email}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Protected</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
