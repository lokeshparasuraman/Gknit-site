'use client';

import React, { useEffect, useState } from 'react';
import { ChevronDown, Eye, EyeOff, Pencil, Save, Search, Shield, UserPlus, Users } from 'lucide-react';
import { adminFetch } from '@/lib/api';
import { AdminEditModal } from './AdminEditModal';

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
  const [members, setMembers] = useState<AdminUserRow[]>([]);
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [showAuditLogs, setShowAuditLogs] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [memberSearch, setMemberSearch] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  // Create modal state
  const [showCreate, setShowCreate] = useState(false);
  const [newUser, setNewUser] = useState({
    fullName: '',
    email: '',
    password: '',
    roleId: '',
  });
  const [showNewPw, setShowNewPw] = useState(false);

  // Edit modal state
  const [editing, setEditing] = useState<AdminUserRow | null>(null);
  const [editDraft, setEditDraft] = useState({
    fullName: '',
    roleId: '',
    isActive: true,
    password: '',
  });
  const [showEditPw, setShowEditPw] = useState(false);

  async function load() {
    const [uRes, rRes, aRes] = await Promise.all([
      adminFetch<{ users: AdminUserRow[] }>('/api/v1/admin/users').catch(() => ({ users: [] })),
      adminFetch<{ roles: RoleRow[] }>('/api/v1/admin/roles').catch(() => ({ roles: [] })),
      adminFetch<{ items: AuditLogRow[] }>('/api/v1/admin/audit-logs?limit=25').catch(() => ({ items: [] })),
    ]);
    // Separate staff employees from registered public website members (exclude deprecated viewer)
    const staffRoles = rRes.roles.filter((r) => r.code !== 'member' && r.code !== 'viewer');
    setUsers(uRes.users.filter((u) => u.role.code !== 'member' && u.role.code !== 'viewer'));
    setMembers(uRes.users.filter((u) => u.role.code === 'member'));
    setRoles(staffRoles);
    setAuditLogs(aRes.items);
    if (!newUser.roleId && staffRoles[0]) {
      setNewUser((prev) => ({ ...prev, roleId: staffRoles[0].id }));
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openEdit(u: AdminUserRow) {
    setEditing(u);
    setEditDraft({
      fullName: u.fullName,
      roleId: u.role.id,
      isActive: u.isActive,
      password: '',
    });
    setShowEditPw(false);
    setFeedback(null);
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      await adminFetch('/api/v1/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          fullName: newUser.fullName.trim(),
          email: newUser.email.trim(),
          password: newUser.password,
          roleId: newUser.roleId,
        }),
      });
      setNewUser((prev) => ({ ...prev, fullName: '', email: '', password: '' }));
      setShowCreate(false);
      setFeedback({ type: 'ok', text: 'Employee account created.' });
      await load();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to create employee account.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setFeedback(null);
    setSaving(true);
    try {
      const payload: {
        fullName: string;
        roleId: string;
        isActive: boolean;
        password?: string;
      } = {
        fullName: editDraft.fullName.trim(),
        roleId: editDraft.roleId,
        isActive: editDraft.isActive,
      };
      if (editDraft.password.trim()) {
        payload.password = editDraft.password;
      }
      await adminFetch(`/api/v1/admin/users/${editing.id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setEditing(null);
      setFeedback({
        type: 'ok',
        text: payload.password
          ? 'Employee details and password updated.'
          : 'Employee details updated.',
      });
      await load();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update employee.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function toggleUserActive(user: AdminUserRow) {
    try {
      await adminFetch(`/api/v1/admin/users/${user.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      await load();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update status.',
      });
    }
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`rounded-2xl border px-4 py-3 text-[13px] font-medium ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Employees Header & List */}
      <div className="rounded-3xl border border-black/7 bg-white p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-black/7 pb-4">
          <div>
            <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
              Employees ({users.length})
            </h3>
            <p className="text-[12.5px] text-[#6e6e73]">
              Manage employee accounts, work emails, roles, and passwords for Employee Sign In.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowCreate(true);
              setShowNewPw(false);
              setFeedback(null);
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0071e3] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#0077ed] shrink-0"
          >
            <UserPlus className="h-4 w-4" />
            Add Employee
          </button>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#86868b]" />
          <input
            type="search"
            value={employeeSearch}
            onChange={(e) => setEmployeeSearch(e.target.value)}
            placeholder="Search employees by name, email, or role..."
            className="w-full rounded-full border border-black/12 bg-[#f5f5f7] pl-10 pr-4 py-2 text-[13px] text-[#1d1d1f] placeholder:text-[#86868b] focus:border-[#0071e3] focus:bg-white focus:outline-none"
          />
        </div>

        {users.filter((u) => {
          const q = employeeSearch.trim().toLowerCase();
          if (!q) return true;
          return (
            u.fullName.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q) ||
            u.role.name.toLowerCase().includes(q)
          );
        }).length === 0 ? (
          <p className="py-6 text-center text-[13px] text-[#6e6e73]">
            {employeeSearch.trim() ? 'No matching employees found.' : 'No employee accounts found.'}
          </p>
        ) : (
          <div className="space-y-2.5">
            {users
              .filter((u) => {
                const q = employeeSearch.trim().toLowerCase();
                if (!q) return true;
                return (
                  u.fullName.toLowerCase().includes(q) ||
                  u.email.toLowerCase().includes(q) ||
                  u.role.name.toLowerCase().includes(q)
                );
              })
              .map((u) => (
              <div
                key={u.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-[#fbfbfd] border border-black/7 px-4 py-3.5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[14.5px] font-semibold text-[#1d1d1f] truncate">
                      {u.fullName}
                    </p>
                    <span className="rounded-full bg-[#0071e3]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#0066cc]">
                      {u.role.name}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[12.5px] text-[#6e6e73] truncate">{u.email}</p>
                  {u.lastLoginAt && (
                    <p className="mt-0.5 text-[11px] text-[#86868b]">
                      Last sign in: {new Date(u.lastLoginAt).toLocaleString('en-IN')}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void toggleUserActive(u)}
                    className={`rounded-full px-3 py-1 text-[11.5px] font-semibold ${
                      u.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {u.isActive ? 'Active' : 'Disabled'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(u)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-black/12 bg-white px-3.5 py-1.5 text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Employee Modal */}
      <AdminEditModal
        open={showCreate}
        title="Add New Employee"
        subtitle="Create a work email, assign a role, and set an initial password."
        onClose={() => setShowCreate(false)}
        maxWidthClass="max-w-[540px]"
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div>
            <label className="block text-[12px] font-semibold text-[#424245] mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              placeholder="Employee full name"
              value={newUser.fullName}
              onChange={(e) => setNewUser({ ...newUser, fullName: e.target.value })}
              className="w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-[13.5px] focus:border-[#0071e3] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#424245] mb-1">
              Work Email ID
            </label>
            <input
              type="email"
              required
              placeholder="employee@gknit.co.in"
              value={newUser.email}
              onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
              className="w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-[13.5px] focus:border-[#0071e3] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#424245] mb-1">
              Role
            </label>
            <select
              value={newUser.roleId}
              onChange={(e) => setNewUser({ ...newUser, roleId: e.target.value })}
              className="w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-[13.5px] bg-white focus:border-[#0071e3] focus:outline-none"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#424245] mb-1">
              Password (8+ chars, A–Z, a–z, 0–9, !@#)
            </label>
            <div className="relative">
              <input
                type={showNewPw ? 'text' : 'password'}
                required
                minLength={8}
                placeholder="Set employee password"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                className="w-full rounded-xl border border-black/15 pl-3.5 pr-10 py-2.5 text-[13.5px] focus:border-[#0071e3] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowNewPw((prev) => !prev)}
                aria-label={showNewPw ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-1.5 my-auto flex h-8 w-8 items-center justify-center rounded-full text-[#6e6e73] hover:text-[#1d1d1f]"
              >
                {showNewPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-full border border-black/15 px-4 py-2 text-[12.5px] font-medium text-[#6e6e73] hover:bg-black/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] px-5 py-2 text-[12.5px] font-semibold text-white hover:bg-[#0077ed] disabled:opacity-50"
            >
              <UserPlus className="h-3.5 w-3.5" />
              {saving ? 'Creating...' : 'Create Employee'}
            </button>
          </div>
        </form>
      </AdminEditModal>

      {/* Edit Employee Modal */}
      <AdminEditModal
        open={Boolean(editing)}
        title={`Edit Employee · ${editing?.fullName || ''}`}
        subtitle={editing?.email}
        onClose={() => setEditing(null)}
        maxWidthClass="max-w-[540px]"
      >
        {editing && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div>
              <label className="block text-[12px] font-semibold text-[#424245] mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={editDraft.fullName}
                onChange={(e) => setEditDraft({ ...editDraft, fullName: e.target.value })}
                className="w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-[13.5px] focus:border-[#0071e3] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#424245] mb-1">
                Work Email ID (read-only)
              </label>
              <input
                type="email"
                disabled
                value={editing.email}
                className="w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-3.5 py-2.5 text-[13.5px] text-[#6e6e73]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#424245] mb-1">
                Role
              </label>
              <select
                value={editDraft.roleId}
                onChange={(e) => setEditDraft({ ...editDraft, roleId: e.target.value })}
                className="w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-[13.5px] bg-white focus:border-[#0071e3] focus:outline-none"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#424245] mb-1">
                Reset Password (leave blank to keep current)
              </label>
              <div className="relative">
                <input
                  type={showEditPw ? 'text' : 'password'}
                  minLength={8}
                  placeholder="New password (8+ chars, A–Z, a–z, 0–9, !@#)"
                  value={editDraft.password}
                  onChange={(e) => setEditDraft({ ...editDraft, password: e.target.value })}
                  className="w-full rounded-xl border border-black/15 pl-3.5 pr-10 py-2.5 text-[13.5px] focus:border-[#0071e3] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowEditPw((prev) => !prev)}
                  aria-label={showEditPw ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-1.5 my-auto flex h-8 w-8 items-center justify-center rounded-full text-[#6e6e73] hover:text-[#1d1d1f]"
                >
                  {showEditPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-[13px] font-medium text-[#1d1d1f]">
              <input
                type="checkbox"
                checked={editDraft.isActive}
                onChange={(e) => setEditDraft({ ...editDraft, isActive: e.target.checked })}
                className="accent-[#0071e3]"
              />
              Account is Active
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-full border border-black/15 px-4 py-2 text-[12.5px] font-medium text-[#6e6e73] hover:bg-black/5"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] px-5 py-2 text-[12.5px] font-semibold text-white hover:bg-[#0077ed] disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </AdminEditModal>

      {/* Roles & Permissions Overview */}
      <div className="rounded-3xl border border-black/7 bg-white p-5 sm:p-6 shadow-xs">
        <h3 className="flex items-center gap-2 text-[16px] font-semibold text-[#1d1d1f] mb-4">
          <Shield className="h-4 w-4 text-[#0066cc]" />
          Role Permission Matrix
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {roles.map((r) => (
            <div key={r.id} className="rounded-2xl border border-black/6 bg-[#fbfbfd] p-4">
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

      {/* Expandable & Searchable Registered Website Users (Members) */}
      <div className="rounded-3xl border border-black/7 bg-white p-5 sm:p-6 shadow-xs">
        <button
          type="button"
          onClick={() => setShowMembers((prev) => !prev)}
          aria-expanded={showMembers}
          className="w-full flex items-center justify-between gap-3 text-left"
        >
          <div className="flex items-center gap-2.5">
            <Users className="h-4 w-4 text-[#0066cc]" />
            <h3 className="text-[16px] font-semibold text-[#1d1d1f]">
              Website Users (Members)
            </h3>
            <span className="rounded-full bg-[#f5f5f7] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#6e6e73]">
              {members.length}
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f5f5f7] px-3 py-1 text-[12px] font-medium text-[#1d1d1f] hover:bg-black/8 transition-colors">
            {showMembers ? 'Hide Users' : 'Manage Users'}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                showMembers ? 'rotate-180' : ''
              }`}
            />
          </span>
        </button>

        {showMembers && (
          <div className="mt-4 pt-4 border-t border-black/7 space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#86868b]" />
              <input
                type="search"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Search website users by name or email..."
                className="w-full rounded-full border border-black/12 bg-[#f5f5f7] pl-10 pr-4 py-2 text-[13px] text-[#1d1d1f] placeholder:text-[#86868b] focus:border-[#0071e3] focus:bg-white focus:outline-none"
              />
            </div>

            {members.filter((m) => {
              const q = memberSearch.trim().toLowerCase();
              if (!q) return true;
              return m.fullName.toLowerCase().includes(q) || m.email.toLowerCase().includes(q);
            }).length === 0 ? (
              <p className="py-4 text-center text-[13px] text-[#6e6e73]">
                No matching website users found.
              </p>
            ) : (
              <div className="space-y-2">
                {members
                  .filter((m) => {
                    const q = memberSearch.trim().toLowerCase();
                    if (!q) return true;
                    return m.fullName.toLowerCase().includes(q) || m.email.toLowerCase().includes(q);
                  })
                  .map((m) => (
                    <div
                      key={m.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#fbfbfd] border border-black/7 px-4 py-3 text-[13px]"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#1d1d1f] truncate">{m.fullName}</p>
                        <p className="text-[12px] text-[#6e6e73] truncate">{m.email}</p>
                        {m.lastLoginAt && (
                          <p className="text-[11px] text-[#86868b]">
                            Last sign in: {new Date(m.lastLoginAt).toLocaleString('en-IN')}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => void toggleUserActive(m)}
                        className={`rounded-full px-3 py-1 text-[11.5px] font-semibold ${
                          m.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-600'
                        }`}
                      >
                        {m.isActive ? 'Active' : 'Disabled'}
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Expandable / Collapsible Activity & Audit Logs */}
      <div className="rounded-3xl border border-black/7 bg-white p-5 sm:p-6 shadow-xs">
        <button
          type="button"
          onClick={() => setShowAuditLogs((prev) => !prev)}
          aria-expanded={showAuditLogs}
          className="w-full flex items-center justify-between gap-3 text-left"
        >
          <div className="flex items-center gap-2.5">
            <h3 className="text-[16px] font-semibold text-[#1d1d1f]">
              Activity &amp; Audit Logs
            </h3>
            <span className="rounded-full bg-[#f5f5f7] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#6e6e73]">
              {auditLogs.length}
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f5f5f7] px-3 py-1 text-[12px] font-medium text-[#1d1d1f] hover:bg-black/8 transition-colors">
            {showAuditLogs ? 'Hide Logs' : 'Show Logs'}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                showAuditLogs ? 'rotate-180' : ''
              }`}
            />
          </span>
        </button>

        {showAuditLogs && (
          <div className="mt-4 pt-4 border-t border-black/7 overflow-x-auto">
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
        )}
      </div>
    </div>
  );
}
