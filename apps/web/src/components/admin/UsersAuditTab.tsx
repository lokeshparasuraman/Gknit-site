'use client';

import React, { useEffect, useState } from 'react';
import { Shield, UserPlus } from 'lucide-react';
import { adminFetch } from '@/lib/api';

interface AdminUserRow {
  id: string;
  email: string;
  fullName: string;
  isActive: boolean;
  lastLoginAt: string | null;
  role: { id: string; code: string; name: string };
}

interface RoleRow {
  id: string;
  code: string;
  name: string;
  description: string | null;
  rolePermissions: Array<{ permission: { id: string; code: string; name: string } }>;
}

interface AuditLogRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  ipAddress: string | null;
  createdAt: string;
  actorUser: { fullName: string; email: string } | null;
}

export function UsersAuditTab() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [feedback, setFeedback] = useState('');
  const [newUser, setNewUser] = useState({
    fullName: '',
    email: '',
    password: '',
    roleId: '',
  });

  async function load() {
    const [uRes, rRes, aRes] = await Promise.all([
      adminFetch<{ users: AdminUserRow[] }>('/api/v1/admin/users').catch(() => ({ users: [] })),
      adminFetch<{ roles: RoleRow[] }>('/api/v1/admin/roles').catch(() => ({ roles: [] })),
      adminFetch<{ items: AuditLogRow[] }>('/api/v1/admin/audit-logs?limit=25').catch(() => ({ items: [] })),
    ]);
    setUsers(uRes.users);
    setRoles(rRes.roles);
    setAuditLogs(aRes.items);
    if (!newUser.roleId && rRes.roles[0]) {
      setNewUser((prev) => ({ ...prev, roleId: rRes.roles[0].id }));
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setFeedback('');
    try {
      await adminFetch('/api/v1/admin/users', {
        method: 'POST',
        body: JSON.stringify(newUser),
      });
      setNewUser((prev) => ({ ...prev, fullName: '', email: '', password: '' }));
      setFeedback('Staff account created securely with Argon2id hashing.');
      await load();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to create user.');
    }
  }

  async function toggleUserActive(user: AdminUserRow) {
    await adminFetch(`/api/v1/admin/users/${user.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !user.isActive }),
    });
    await load();
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-[13px] text-emerald-700">
          {feedback}
        </div>
      )}

      {/* Create Staff User */}
      <form
        onSubmit={handleCreateUser}
        className="rounded-2xl border border-black/7 bg-white p-6 space-y-4"
      >
        <h3 className="flex items-center gap-2 text-[16px] font-semibold text-[#1d1d1f]">
          <UserPlus className="h-4 w-4 text-[#0066cc]" />
          Create Team Member
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[13px]">
          <input
            type="text"
            required
            placeholder="Full Name"
            value={newUser.fullName}
            onChange={(e) => setNewUser({ ...newUser, fullName: e.target.value })}
            className="rounded-xl border border-black/15 px-3 py-2"
          />
          <input
            type="email"
            required
            placeholder="staff@gknit.co.in"
            value={newUser.email}
            onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
            className="rounded-xl border border-black/15 px-3 py-2"
          />
          <input
            type="password"
            required
            placeholder="Strong password (10+ chars)"
            value={newUser.password}
            onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
            className="rounded-xl border border-black/15 px-3 py-2"
          />
          <select
            value={newUser.roleId}
            onChange={(e) => setNewUser({ ...newUser, roleId: e.target.value })}
            className="rounded-xl border border-black/15 px-3 py-2"
          >
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="rounded-full bg-[#2f78c4] px-5 py-2 text-[13px] font-medium text-white hover:bg-[#1e5fa8]"
        >
          Create User
        </button>
      </form>

      {/* Users Table */}
      <div className="rounded-2xl border border-black/7 bg-white p-6">
        <h3 className="text-[16px] font-semibold text-[#1d1d1f] mb-4">Users &amp; Roles</h3>
        <div className="space-y-2.5">
          {users.map((u) => (
            <div
              key={u.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#f8fafc] border border-black/6 px-4 py-3 text-[13px]"
            >
              <div>
                <p className="font-semibold text-[#1d1d1f]">{u.fullName}</p>
                <p className="text-[12px] text-[#6e6e73]">
                  {u.email} · Role: <strong className="text-[#1d1d1f]">{u.role.name}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => void toggleUserActive(u)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                  u.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-600'
                }`}
              >
                {u.isActive ? 'Active' : 'Disabled'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Roles & Permissions Overview */}
      <div className="rounded-2xl border border-black/7 bg-white p-6">
        <h3 className="flex items-center gap-2 text-[16px] font-semibold text-[#1d1d1f] mb-4">
          <Shield className="h-4 w-4 text-[#0066cc]" />
          Role Permission Matrix
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {roles.map((r) => (
            <div key={r.id} className="rounded-xl border border-black/6 bg-[#f8fafc] p-4">
              <p className="text-[14px] font-semibold text-[#1d1d1f]">{r.name}</p>
              <p className="text-[12px] text-[#6e6e73] mt-0.5">{r.description}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {r.rolePermissions.map((rp) => (
                  <span
                    key={rp.permission.id}
                    className="rounded-md bg-white border border-black/8 px-2 py-0.5 font-mono text-[10px] text-[#424245]"
                  >
                    {rp.permission.code}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Security Audit Logs */}
      <div className="rounded-2xl border border-black/7 bg-white p-6">
        <h3 className="text-[16px] font-semibold text-[#1d1d1f] mb-4">Security &amp; Action Audit Logs</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[12px]">
            <thead>
              <tr className="border-b border-black/8 text-[11px] uppercase text-[#86868b]">
                <th className="py-2 pr-4">Timestamp</th>
                <th className="py-2 pr-4">Actor</th>
                <th className="py-2 pr-4">Action</th>
                <th className="py-2 pr-4">Entity</th>
                <th className="py-2">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 pr-4 whitespace-nowrap text-[#6e6e73]">
                    {new Date(log.createdAt).toLocaleString('en-IN')}
                  </td>
                  <td className="py-2.5 pr-4 font-medium text-[#1d1d1f]">
                    {log.actorUser ? log.actorUser.fullName : 'Public / System'}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-[#0066cc]">{log.action}</td>
                  <td className="py-2.5 pr-4 text-[#6e6e73]">{log.entityType}</td>
                  <td className="py-2.5 font-mono text-[#86868b]">{log.ipAddress || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
