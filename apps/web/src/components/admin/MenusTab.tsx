'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import { adminFetch } from '@/lib/api';
import { AdminEditModal } from '@/components/admin/AdminEditModal';
import type { NavMenuConfigItem } from '@/lib/types';

export const DEFAULT_NAV_MENUS: NavMenuConfigItem[] = [
  { id: 'industries', label: 'Industries', href: '/industries', enabled: true },
  { id: 'services', label: 'Services', href: '/solutions', enabled: true },
  { id: 'insights', label: 'Insights', href: '/insights', enabled: true },
  { id: 'careers', label: 'Careers', href: '/careers', enabled: true },
  { id: 'newsroom', label: 'Newsroom', href: '/newsroom', enabled: true },
  { id: 'about', label: 'About', href: '/about', enabled: true },
];

export function MenusTab() {
  const [items, setItems] = useState<NavMenuConfigItem[]>(DEFAULT_NAV_MENUS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [draft, setDraft] = useState<{ index: number | null; item: NavMenuConfigItem } | null>(null);

  async function loadMenus() {
    setLoading(true);
    setError('');
    try {
      const res = await adminFetch<{ navMenus?: NavMenuConfigItem[] | null }>(
        '/api/v1/admin/site-modules'
      );
      if (Array.isArray(res.navMenus)) {
        setItems(res.navMenus);
      } else {
        setItems(DEFAULT_NAV_MENUS);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load menus.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadMenus();
  }, []);

  async function persistMenus(next: NavMenuConfigItem[], message: string) {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const res = await adminFetch<{ items: NavMenuConfigItem[] }>(
        '/api/v1/admin/site-modules/nav-menus',
        {
          method: 'PUT',
          body: JSON.stringify({ items: next }),
        }
      );
      setItems(res.items);
      setNotice(message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save menus.');
    } finally {
      setSaving(false);
    }
  }

  function handleSaveDraft(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    const clean: NavMenuConfigItem = {
      id: draft.item.id.trim() || `custom-${Date.now()}`,
      label: draft.item.label.trim(),
      href: draft.item.href.trim() || '/',
      enabled: draft.item.enabled,
    };
    if (!clean.label) {
      setError('Menu label is required.');
      return;
    }
    const next = [...items];
    if (draft.index === null) {
      next.push(clean);
    } else {
      next[draft.index] = clean;
    }
    setDraft(null);
    void persistMenus(next, 'Navigation menus saved live.');
  }

  function moveItem(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    void persistMenus(next, 'Menu order updated live.');
  }

  function toggleItem(index: number) {
    const next = items.map((item, i) =>
      i === index ? { ...item, enabled: !item.enabled } : item
    );
    void persistMenus(next, 'Menu visibility updated live.');
  }

  function deleteItem(index: number) {
    const target = items[index];
    if (!target) return;
    const next = items.filter((_, i) => i !== index);
    void persistMenus(next, `"${target.label}" removed from navigation.`);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#d2d2d7] bg-white p-5">
        <div>
          <h2 className="text-[17px] font-semibold text-[#1d1d1f]">Top Navigation Menus</h2>
          <p className="text-[13px] text-[#6e6e73] mt-0.5">
            Rename, reorder, show/hide, add, or delete navbar links. Dropdown contents update automatically from your live pages.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadMenus()}
            disabled={loading || saving}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#86868b] bg-white px-4 py-2 text-[13px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() =>
              setDraft({
                index: null,
                item: { id: `custom-${Date.now()}`, label: '', href: '/', enabled: true },
              })
            }
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#0077ed]"
          >
            <Plus className="h-4 w-4" />
            Add Menu Link
          </button>
        </div>
      </div>

      {(notice || error) && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-[13px] font-medium ${
            error
              ? 'border-rose-300 bg-rose-50 text-rose-700'
              : 'border-emerald-300 bg-emerald-50 text-emerald-700'
          }`}
        >
          {!error && <CheckCircle2 className="h-4 w-4 shrink-0" />}
          <span>{error || notice}</span>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-[#d2d2d7] bg-white divide-y divide-[#d2d2d7]">
        {loading ? (
          <div className="p-8 text-center text-[13.5px] text-[#6e6e73]">Loading menus...</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-[13.5px] text-[#6e6e73]">
            No menu items configured. Click <strong>Add Menu Link</strong> to create one.
          </div>
        ) : (
          items.map((item, idx) => (
            <div
              key={`${item.id}-${idx}`}
              className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 ${
                item.enabled ? '' : 'bg-[#f5f5f7]/70 opacity-75'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[15px] font-semibold text-[#1d1d1f]">{item.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      item.enabled
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-[#e5e5ea] text-[#6e6e73]'
                    }`}
                  >
                    {item.enabled ? 'Visible' : 'Hidden'}
                  </span>
                </div>
                <p className="text-[12.5px] text-[#6e6e73] mt-0.5 font-mono">{item.href}</p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => moveItem(idx, -1)}
                  disabled={idx === 0 || saving}
                  aria-label="Move up"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#c7c7cc] bg-white text-[#1d1d1f] hover:bg-[#f5f5f7] disabled:opacity-35"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveItem(idx, 1)}
                  disabled={idx === items.length - 1 || saving}
                  aria-label="Move down"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#c7c7cc] bg-white text-[#1d1d1f] hover:bg-[#f5f5f7] disabled:opacity-35"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleItem(idx)}
                  disabled={saving}
                  className="inline-flex items-center gap-1 rounded-full border border-[#c7c7cc] bg-white px-3 py-1.5 text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7]"
                >
                  {item.enabled ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {item.enabled ? 'Hide' : 'Show'}
                </button>
                <button
                  type="button"
                  onClick={() => setDraft({ index: idx, item: { ...item } })}
                  disabled={saving}
                  className="inline-flex items-center gap-1 rounded-full border border-[#0071e3] bg-white px-3 py-1.5 text-[12px] font-medium text-[#0071e3] hover:bg-[#0071e3] hover:text-white"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => deleteItem(idx)}
                  disabled={saving}
                  className="inline-flex items-center gap-1 rounded-full border border-rose-400 bg-white px-3 py-1.5 text-[12px] font-medium text-rose-600 hover:bg-rose-600 hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {draft && (
        <AdminEditModal
          open={true}
          title={draft.index === null ? 'Add Menu Link' : `Edit Menu · ${draft.item.label}`}
          subtitle="Changes apply immediately to the website navbar."
          onClose={() => setDraft(null)}
        >
          <form onSubmit={handleSaveDraft} className="space-y-4">
            <div>
              <label className="block text-[12.5px] font-medium text-[#1d1d1f] mb-1.5">
                Menu Label <span className="text-[#d93025]">*</span>
              </label>
              <input
                type="text"
                required
                value={draft.item.label}
                onChange={(e) =>
                  setDraft({ ...draft, item: { ...draft.item, label: e.target.value } })
                }
                placeholder="e.g. Services"
                className="w-full rounded-xl border border-[#b0b0b8] bg-white px-3.5 py-2.5 text-[14px] text-[#1d1d1f]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-[#1d1d1f] mb-1.5">
                Target URL <span className="text-[#d93025]">*</span>
              </label>
              <input
                type="text"
                required
                value={draft.item.href}
                onChange={(e) =>
                  setDraft({ ...draft, item: { ...draft.item, href: e.target.value } })
                }
                placeholder="e.g. /solutions or /contact"
                className="w-full rounded-xl border border-[#b0b0b8] bg-white px-3.5 py-2.5 text-[14px] font-mono text-[#1d1d1f]"
              />
            </div>

            <label className="flex items-center gap-2.5 text-[13.5px] text-[#1d1d1f] pt-1">
              <input
                type="checkbox"
                checked={draft.item.enabled}
                onChange={(e) =>
                  setDraft({ ...draft, item: { ...draft.item, enabled: e.target.checked } })
                }
                className="h-4 w-4 accent-[#0071e3]"
              />
              Visible in top navigation bar
            </label>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#d2d2d7]">
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="rounded-full border border-[#86868b] bg-white px-4 py-2 text-[13px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] px-5 py-2 text-[13px] font-medium text-white hover:bg-[#0077ed] disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                Save Menu
              </button>
            </div>
          </form>
        </AdminEditModal>
      )}
    </div>
  );
}
