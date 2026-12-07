"use client";

import React, { useState } from "react";
import { Database, ShieldCheck, UserPlus } from "lucide-react";
import type {
  AuditEventRecord,
  DeliveryBatchRecord,
  SessionUser,
  UserRecord,
  UserRole,
} from "@/lib/types";

interface AdminClientProps {
  currentUser: SessionUser;
  initialUsers: Array<Omit<UserRecord, "passwordHash">>;
  initialBatches: DeliveryBatchRecord[];
  initialAuditEvents: AuditEventRecord[];
  databaseConfigured: boolean;
}

export function AdminClient({
  currentUser,
  initialUsers,
  initialBatches,
  initialAuditEvents,
  databaseConfigured,
}: AdminClientProps) {
  const [users, setUsers] = useState(initialUsers);
  const [auditEvents, setAuditEvents] = useState(initialAuditEvents);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("RoutePulse@2026");
  const [role, setRole] = useState<UserRole>("DRIVER");
  const [phone, setPhone] = useState("+91-98801-00000");
  const [notice, setNotice] = useState<string | null>(null);

  const isAdmin = currentUser.role === "ADMIN";

  async function refreshAdmin() {
    const res = await fetch("/api/admin");
    if (res.ok) {
      const data = (await res.json()) as {
        users: Array<Omit<UserRecord, "passwordHash">>;
        auditEvents: AuditEventRecord[];
      };
      setUsers(data.users);
      setAuditEvents(data.auditEvents);
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, role, phone }),
    });
    const data = (await res.json()) as { error?: string };
    if (res.ok) {
      setName("");
      setEmail("");
      setNotice("User account created and logged.");
      await refreshAdmin();
    } else {
      setNotice(data.error ?? "Failed to create user");
    }
  }

  async function toggleUser(userId: string) {
    setNotice(null);
    const res = await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    if (res.ok) {
      await refreshAdmin();
    } else {
      const data = (await res.json()) as { error?: string };
      setNotice(data.error ?? "Permission denied");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Admin Control, Batch Registry &amp; Audit Log
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Manage RBAC accounts, inspect delivery batches, and audit all
            algorithmic reroutes.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-900 text-xs text-slate-200 self-start">
          <Database className="h-3.5 w-3.5 text-emerald-400" />
          Storage Mode:{" "}
          <span className="font-mono text-emerald-300">
            {databaseConfigured ? "PostgreSQL (Prisma)" : "Seeded Demo Store"}
          </span>
        </div>
      </div>

      {notice ? (
        <div className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-4 py-2.5 text-xs text-cyan-200">
          {notice}
        </div>
      ) : null}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Users Table */}
        <div className="xl:col-span-8 rounded-2xl border border-slate-800 bg-[#0b1120] p-5 space-y-3">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Organization Accounts &amp; Roles
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2.5 pr-3">Name</th>
                  <th className="py-2.5 pr-3">Email</th>
                  <th className="py-2.5 pr-3">Role</th>
                  <th className="py-2.5 pr-3">Phone</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {users.map((u) => (
                  <tr key={u.id} className="text-slate-200">
                    <td className="py-3 pr-3 font-medium">{u.name}</td>
                    <td className="py-3 pr-3 text-slate-400">{u.email}</td>
                    <td className="py-3 pr-3 font-mono text-cyan-300">
                      {u.role}
                    </td>
                    <td className="py-3 pr-3">{u.phone}</td>
                    <td className="py-3">
                      <button
                        type="button"
                        disabled={!isAdmin || u.id === currentUser.id}
                        onClick={() => void toggleUser(u.id)}
                        className={`px-2.5 py-1 rounded-lg text-xs border cursor-pointer disabled:opacity-50 ${
                          u.active
                            ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                            : "bg-rose-500/15 border-rose-500/40 text-rose-300"
                        }`}
                      >
                        {u.active ? "Active" : "Suspended"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Create User (Admin Only) */}
        <form
          onSubmit={handleCreateUser}
          className="xl:col-span-4 rounded-2xl border border-slate-800 bg-[#0b1120] p-5 space-y-3"
        >
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-cyan-400" />
            Provision New User
          </h3>
          {!isAdmin ? (
            <div className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3">
              Signed in as {currentUser.role}. Sign in as ADMIN (`admin@routepulse.in`) to create or suspend accounts.
            </div>
          ) : null}

          <input
            type="text"
            required
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={!isAdmin}
            className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white disabled:opacity-50"
          />
          <input
            type="email"
            required
            placeholder="Work Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={!isAdmin}
            className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white disabled:opacity-50"
          />
          <input
            type="text"
            required
            placeholder="Phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            disabled={!isAdmin}
            className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white disabled:opacity-50"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              disabled={!isAdmin}
              className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white disabled:opacity-50"
            >
              <option value="DRIVER">DRIVER</option>
              <option value="FLEET_MANAGER">FLEET_MANAGER</option>
              <option value="ADMIN">ADMIN</option>
            </select>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={!isAdmin}
              className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white disabled:opacity-50"
            />
          </div>
          <button
            type="submit"
            disabled={!isAdmin}
            className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-semibold text-xs cursor-pointer"
          >
            Create Account
          </button>
        </form>
      </div>

      {/* Delivery Batches & Chronological Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-5 space-y-3">
          <h3 className="text-sm font-semibold text-white">
            Managed Delivery Batches ({initialBatches.length})
          </h3>
          <div className="space-y-2.5">
            {initialBatches.map((b) => (
              <div
                key={b.id}
                className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">{b.name}</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-mono">
                    {b.status}
                  </span>
                </div>
                <div className="text-slate-400">
                  Mode: {b.optimizationMode} · {b.stops.length} stops ·{" "}
                  {b.plannedDistanceKm} km · ₹{b.plannedFuelCostInr} · Score{" "}
                  {b.efficiencyScore}/100
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-5 space-y-3">
          <h3 className="text-sm font-semibold text-white">
            System Security &amp; Optimization Audit Trail
          </h3>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {auditEvents.map((ev) => (
              <div
                key={ev.id}
                className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3 text-xs"
              >
                <div className="flex items-center justify-between text-slate-400 mb-1">
                  <span className="font-mono text-cyan-300">{ev.action}</span>
                  <span>
                    {ev.actorName} ({ev.actorRole})
                  </span>
                </div>
                <div className="text-slate-200">{ev.summary}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
