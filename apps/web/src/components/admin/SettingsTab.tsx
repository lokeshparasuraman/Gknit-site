'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { adminFetch } from '@/lib/api';
import type { CompanySettingsDto, SocialLinkDto } from '@/lib/types';

export function SettingsTab() {
  const [settings, setSettings] = useState<CompanySettingsDto | null>(null);
  const [socialLinks, setSocialLinks] = useState<SocialLinkDto[]>([]);
  const [newSocial, setNewSocial] = useState({ platform: '', label: '', url: '' });
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  async function load() {
    const [sRes, slRes] = await Promise.all([
      adminFetch<{ settings: CompanySettingsDto }>('/api/v1/admin/settings'),
      adminFetch<{ links: SocialLinkDto[] }>('/api/v1/admin/social-links'),
    ]);
    setSettings(sRes.settings);
    setSocialLinks(slRes.links);
  }

  useEffect(() => {
    void load();
  }, []);

  async function saveCompany(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setFeedback('');
    setError('');
    try {
      await adminFetch('/api/v1/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          brandName: settings.brandName,
          legalName: settings.legalName,
          domain: settings.domain,
          primaryPhone: settings.primaryPhone,
          secondaryPhone: settings.secondaryPhone || null,
          email: settings.email,
          whatsappNumber: settings.whatsappNumber || null,
          addressLine: settings.addressLine || null,
          city: settings.city,
          state: settings.state,
          country: settings.country,
          postalCode: settings.postalCode || null,
          currency: settings.currency,
          timezone: settings.timezone,
          businessHours: settings.businessHours || null,
          aboutSummary: settings.aboutSummary || null,
          metaTitle: settings.metaTitle || null,
          metaDescription: settings.metaDescription || null,
        }),
      });
      setFeedback('Company settings saved and synced live to website.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.');
    }
  }

  async function updateSocialLink(link: SocialLinkDto) {
    setFeedback('');
    setError('');
    try {
      await adminFetch(`/api/v1/admin/social-links/${link.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          platform: link.platform.trim().toLowerCase(),
          label: link.label.trim(),
          url: link.url.trim(),
          isActive: link.isActive,
        }),
      });
      setFeedback(`Updated "${link.label}" link.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update social link.');
    }
  }

  async function addSocialLink(e: React.FormEvent) {
    e.preventDefault();
    setFeedback('');
    setError('');
    try {
      await adminFetch('/api/v1/admin/social-links', {
        method: 'POST',
        body: JSON.stringify({
          platform: newSocial.platform.trim().toLowerCase(),
          label: newSocial.label.trim(),
          url: newSocial.url.trim(),
          isActive: true,
        }),
      });
      setNewSocial({ platform: '', label: '', url: '' });
      setFeedback('Social link added and synced live.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add social link.');
    }
  }

  async function deleteSocialLink(link: SocialLinkDto) {
    setFeedback('');
    setError('');
    try {
      await adminFetch(`/api/v1/admin/social-links/${link.id}`, { method: 'DELETE' });
      setFeedback(`Removed "${link.label}" link.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete social link.');
    }
  }

  if (!settings) return <p className="text-[13px] text-[#6e6e73]">Loading company settings...</p>;

  return (
    <div className="space-y-6">
      {feedback && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-[13px] text-emerald-700">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-[13px] text-red-700">
          {error}
        </div>
      )}

      {/* Company Information */}
      <form
        onSubmit={saveCompany}
        className="rounded-[24px] border border-black/7 bg-white p-6 sm:p-7 space-y-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/7 pb-4">
          <div>
            <h3 className="text-[18px] font-semibold text-[#1d1d1f]">Company Information</h3>
            <p className="text-[12px] text-[#6e6e73]">
              Every field updates the website footer, Contact page, About page, and SEO metadata live.
            </p>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#2f78c4] px-5 py-2 text-[13px] font-medium text-white hover:bg-[#1e5fa8] transition-colors"
          >
            <Save className="h-4 w-4" />
            Save Settings
          </button>
        </div>

        <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-[13px]">
          {[
            { label: 'Brand Name', key: 'brandName' as const },
            { label: 'Legal Name', key: 'legalName' as const },
            { label: 'Website Domain', key: 'domain' as const },
            { label: 'Primary Phone', key: 'primaryPhone' as const },
            { label: 'Secondary Phone', key: 'secondaryPhone' as const },
            { label: 'Contact Email', key: 'email' as const },
            { label: 'WhatsApp Number (digits)', key: 'whatsappNumber' as const },
            { label: 'Office Street Address', key: 'addressLine' as const },
            { label: 'City', key: 'city' as const },
            { label: 'State', key: 'state' as const },
            { label: 'Country', key: 'country' as const },
            { label: 'Postal Code', key: 'postalCode' as const },
            { label: 'Currency (3-letter)', key: 'currency' as const },
            { label: 'Timezone', key: 'timezone' as const },
            { label: 'Business Hours', key: 'businessHours' as const },
            { label: 'SEO Meta Title', key: 'metaTitle' as const },
          ].map((field) => (
            <div key={field.key}>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] mb-1">
                {field.label}
              </label>
              <input
                type="text"
                value={settings[field.key] ?? ''}
                onChange={(e) => setSettings({ ...settings, [field.key]: e.target.value })}
                className="w-full rounded-xl border border-black/15 bg-[#f8fafc] px-3 py-2 focus:border-[#2f78c4] focus:bg-white focus:outline-none"
              />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] mb-1">
              Footer / Company Introduction
            </label>
            <textarea
              rows={3}
              value={settings.aboutSummary ?? ''}
              onChange={(e) => setSettings({ ...settings, aboutSummary: e.target.value })}
              className="w-full rounded-xl border border-black/15 bg-[#f8fafc] p-3 text-[13px] focus:border-[#2f78c4] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] mb-1">
              SEO Meta Description
            </label>
            <textarea
              rows={3}
              value={settings.metaDescription ?? ''}
              onChange={(e) => setSettings({ ...settings, metaDescription: e.target.value })}
              className="w-full rounded-xl border border-black/15 bg-[#f8fafc] p-3 text-[13px] focus:border-[#2f78c4] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
        </div>
      </form>

      {/* Social Media Links — Fully Editable, Toggleable & Deletable */}
      <div className="rounded-[24px] border border-black/7 bg-white p-6 sm:p-7 space-y-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        <div>
          <h3 className="text-[18px] font-semibold text-[#1d1d1f]">Social Media Links</h3>
          <p className="text-[12px] text-[#6e6e73]">
            Edit LinkedIn, Instagram, Facebook, WhatsApp, YouTube, or X URLs directly, hide them, or delete them.
          </p>
        </div>

        <div className="space-y-3">
          {socialLinks.map((link) => (
            <SocialLinkRow
              key={link.id}
              link={link}
              onSave={updateSocialLink}
              onDelete={deleteSocialLink}
            />
          ))}
          {socialLinks.length === 0 && (
            <p className="text-[13px] text-[#6e6e73] py-2">
              No social links configured. Add one below to show social icons in the website footer.
            </p>
          )}
        </div>

        <form onSubmit={addSocialLink} className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-3 border-t border-black/6">
          <input
            type="text"
            required
            placeholder="platform (e.g. youtube, x)"
            value={newSocial.platform}
            onChange={(e) => setNewSocial({ ...newSocial, platform: e.target.value })}
            className="rounded-xl border border-black/15 bg-[#f8fafc] px-3 py-2 text-[13px] focus:border-[#2f78c4] focus:bg-white focus:outline-none"
          />
          <input
            type="text"
            required
            placeholder="Label (e.g. YouTube)"
            value={newSocial.label}
            onChange={(e) => setNewSocial({ ...newSocial, label: e.target.value })}
            className="rounded-xl border border-black/15 bg-[#f8fafc] px-3 py-2 text-[13px] focus:border-[#2f78c4] focus:bg-white focus:outline-none"
          />
          <input
            type="url"
            required
            placeholder="https://..."
            value={newSocial.url}
            onChange={(e) => setNewSocial({ ...newSocial, url: e.target.value })}
            className="rounded-xl border border-black/15 bg-[#f8fafc] px-3 py-2 text-[13px] focus:border-[#2f78c4] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#000048] px-4 py-2 text-[13px] font-medium text-white hover:bg-black transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Link
          </button>
        </form>
      </div>
    </div>
  );
}

function SocialLinkRow({
  link,
  onSave,
  onDelete,
}: {
  link: SocialLinkDto;
  onSave: (updated: SocialLinkDto) => Promise<void>;
  onDelete: (link: SocialLinkDto) => Promise<void>;
}) {
  const [draft, setDraft] = useState<SocialLinkDto>(link);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(link);
  }, [link]);

  async function handleSave() {
    setSaving(true);
    try {
      await onSave(draft);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-2xl bg-[#f8fafc] border border-black/7 p-3.5 grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-center">
      <input
        type="text"
        value={draft.platform}
        onChange={(e) => setDraft({ ...draft, platform: e.target.value })}
        aria-label="Platform"
        placeholder="platform"
        className="lg:col-span-2 rounded-xl border border-black/12 bg-white px-3 py-1.5 text-[12px] font-mono focus:border-[#2f78c4] focus:outline-none"
      />
      <input
        type="text"
        value={draft.label}
        onChange={(e) => setDraft({ ...draft, label: e.target.value })}
        aria-label="Label"
        placeholder="Label"
        className="lg:col-span-2 rounded-xl border border-black/12 bg-white px-3 py-1.5 text-[13px] font-medium focus:border-[#2f78c4] focus:outline-none"
      />
      <input
        type="url"
        value={draft.url}
        onChange={(e) => setDraft({ ...draft, url: e.target.value })}
        aria-label="URL"
        placeholder="https://..."
        className="lg:col-span-5 rounded-xl border border-black/12 bg-white px-3 py-1.5 text-[12px] font-mono focus:border-[#2f78c4] focus:outline-none"
      />
      <div className="lg:col-span-3 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => void onSave({ ...draft, isActive: !draft.isActive })}
          className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
            draft.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-600'
          }`}
        >
          {draft.isActive ? 'Visible' : 'Hidden'}
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="inline-flex items-center gap-1 rounded-full bg-[#2f78c4] px-3 py-1 text-[12px] font-medium text-white hover:bg-[#1e5fa8] disabled:opacity-60"
        >
          <Save className="h-3.5 w-3.5" />
          Save
        </button>
        <button
          type="button"
          onClick={() => void onDelete(link)}
          aria-label={`Delete ${link.label}`}
          className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
