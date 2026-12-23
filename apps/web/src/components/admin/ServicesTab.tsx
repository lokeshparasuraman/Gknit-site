'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import { adminFetch } from '@/lib/api';
import type { ServiceCategoryDto, ServiceDto } from '@/lib/types';
import { AdminImagePicker } from './AdminImagePicker';
import { AdminEditModal } from './AdminEditModal';

export function ServicesTab() {
  const [categories, setCategories] = useState<ServiceCategoryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [showNewCat, setShowNewCat] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);

  const [newCat, setNewCat] = useState({
    name: '',
    slug: '',
    tagline: '',
    headline: '',
    description: '',
    accentColor: '#2f78c4',
    heroImageUrl: '',
  });

  const [newSvc, setNewSvc] = useState({
    categoryId: '',
    name: '',
    slug: '',
    shortDescription: '',
    fullDescription: '',
    featuresText: '',
    imageUrl: '',
  });

  async function load() {
    setLoading(true);
    try {
      const res = await adminFetch<{ categories: ServiceCategoryDto[] }>(
        '/api/v1/admin/service-categories'
      );
      setCategories(res.categories);
      if (!newSvc.categoryId && res.categories[0]) {
        setNewSvc((prev) => ({ ...prev, categoryId: res.categories[0].id }));
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function createCategory(e: React.FormEvent) {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await adminFetch('/api/v1/admin/service-categories', {
        method: 'POST',
        body: JSON.stringify({
          name: newCat.name.trim(),
          slug: newCat.slug.trim().toLowerCase(),
          tagline: newCat.tagline.trim() || newCat.name.trim(),
          headline: newCat.headline.trim() || newCat.name.trim(),
          description: newCat.description.trim(),
          accentColor: newCat.accentColor || '#2f78c4',
          heroImageUrl: newCat.heroImageUrl.trim() || null,
          heroTheme: 'light',
          displayOrder: categories.length + 1,
          isActive: true,
          isFeatured: true,
        }),
      });
      setNewCat({
        name: '',
        slug: '',
        tagline: '',
        headline: '',
        description: '',
        accentColor: '#2f78c4',
        heroImageUrl: '',
      });
      setShowNewCat(false);
      setMessage('New solution category created and synced live.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create category.');
    }
  }

  async function saveCategory(catId: string, payload: Partial<ServiceCategoryDto>) {
    setMessage('');
    setError('');
    try {
      await adminFetch(`/api/v1/admin/service-categories/${catId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setMessage('Category updated and synced live.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update category.');
    }
  }

  async function deleteCategory(cat: ServiceCategoryDto) {
    if (!window.confirm(`Delete or hide "${cat.name}" and its services from the website?`)) return;
    setMessage('');
    setError('');
    try {
      const res = await adminFetch<{ softDeleted?: boolean }>(
        `/api/v1/admin/service-categories/${cat.id}`,
        { method: 'DELETE' }
      );
      setMessage(
        res.softDeleted
          ? `"${cat.name}" has historical leads, so it was hidden from the public website.`
          : `"${cat.name}" was deleted and removed from the website.`
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete category.');
    }
  }

  async function createService(e: React.FormEvent) {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const features = newSvc.featuresText
        .split('\n')
        .map((f) => f.trim())
        .filter(Boolean);
      await adminFetch('/api/v1/admin/services', {
        method: 'POST',
        body: JSON.stringify({
          categoryId: newSvc.categoryId,
          name: newSvc.name.trim(),
          slug: newSvc.slug.trim().toLowerCase(),
          shortDescription: newSvc.shortDescription.trim(),
          fullDescription: newSvc.fullDescription.trim() || newSvc.shortDescription.trim(),
          features,
          benefits: [],
          useCases: [],
          imageUrl: newSvc.imageUrl.trim() || null,
          isActive: true,
        }),
      });
      setNewSvc((prev) => ({
        ...prev,
        name: '',
        slug: '',
        shortDescription: '',
        fullDescription: '',
        featuresText: '',
        imageUrl: '',
      }));
      setMessage('New service created and published live.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create service.');
    }
  }

  async function saveService(svcId: string, payload: Partial<ServiceDto>) {
    setMessage('');
    setError('');
    try {
      await adminFetch(`/api/v1/admin/services/${svcId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setMessage('Service updated and synced live.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update service.');
    }
  }

  async function deleteService(svc: ServiceDto) {
    if (!window.confirm(`Delete "${svc.name}" from the website?`)) return;
    setMessage('');
    setError('');
    try {
      const res = await adminFetch<{ softDeleted?: boolean }>(`/api/v1/admin/services/${svc.id}`, {
        method: 'DELETE',
      });
      setMessage(
        res.softDeleted
          ? `"${svc.name}" has linked leads, so it was hidden from the website.`
          : `"${svc.name}" deleted and removed from the website.`
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete service.');
    }
  }

  if (loading) return <p className="text-[13px] text-[#6e6e73]">Loading services catalog...</p>;

  return (
    <div className="space-y-6">
      {message && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-[13px] text-emerald-700">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-[13px] text-red-700">
          {error}
        </div>
      )}

      {/* Quick Action Bar: Add Category + Add Service */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-[#6e6e73]">
          Edit or delete any pillar or service below. Website navbar, footer, and pages stay aligned automatically.
        </p>
        <button
          type="button"
          onClick={() => setShowNewCat((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#000048] px-4 py-2 text-[12px] font-medium text-white hover:bg-black transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          {showNewCat ? 'Close New Category' : 'Add Solution Category'}
        </button>
      </div>

      {/* Create New Category */}
      {showNewCat && (
        <form
          onSubmit={createCategory}
          className="rounded-[24px] border border-black/8 bg-white p-6 space-y-4 shadow-sm"
        >
          <h3 className="text-[16px] font-semibold text-[#1d1d1f]">New Solution Category</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder="Category Name (e.g. Cloud Hosting)"
              value={newCat.name}
              onChange={(e) =>
                setNewCat({
                  ...newCat,
                  name: e.target.value,
                  slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
                })
              }
              className="rounded-xl border border-black/15 bg-[#f8fafc] px-3 py-2 text-[13px]"
            />
            <input
              type="text"
              required
              placeholder="slug (e.g. cloud-hosting)"
              value={newCat.slug}
              onChange={(e) => setNewCat({ ...newCat, slug: e.target.value })}
              className="rounded-xl border border-black/15 bg-[#f8fafc] px-3 py-2 text-[13px] font-mono"
            />
            <input
              type="text"
              required
              placeholder="Tagline (e.g. Fast. Reliable. Managed.)"
              value={newCat.tagline}
              onChange={(e) => setNewCat({ ...newCat, tagline: e.target.value })}
              className="rounded-xl border border-black/15 bg-[#f8fafc] px-3 py-2 text-[13px]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Hero Headline"
              value={newCat.headline}
              onChange={(e) => setNewCat({ ...newCat, headline: e.target.value })}
              className="rounded-xl border border-black/15 bg-[#f8fafc] px-3 py-2 text-[13px]"
            />
            <input
              type="text"
              required
              placeholder="Short Description"
              value={newCat.description}
              onChange={(e) => setNewCat({ ...newCat, description: e.target.value })}
              className="rounded-xl border border-black/15 bg-[#f8fafc] px-3 py-2 text-[13px]"
            />
          </div>
          <AdminImagePicker
            label="Category Hero Image"
            value={newCat.heroImageUrl}
            onChange={(url) => setNewCat({ ...newCat, heroImageUrl: url })}
            folder="categories"
          />
          <button
            type="submit"
            className="rounded-full bg-[#2f78c4] px-5 py-2 text-[13px] font-medium text-white hover:bg-[#1e5fa8]"
          >
            Create Category
          </button>
        </form>
      )}

      {/* Create New Service */}
      {categories.length > 0 && (
        <form
          onSubmit={createService}
          className="rounded-[24px] border border-black/7 bg-white p-6 space-y-4 shadow-[0_2px_12px_rgba(0,0,0,0.02)]"
        >
          <h3 className="flex items-center gap-2 text-[16px] font-semibold text-[#1d1d1f]">
            <Plus className="h-4 w-4 text-[#0066cc]" />
            Add New Service Item
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={newSvc.categoryId}
              onChange={(e) => setNewSvc({ ...newSvc, categoryId: e.target.value })}
              className="rounded-xl border border-black/15 bg-[#f8fafc] px-3 py-2 text-[13px]"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Service Name"
              value={newSvc.name}
              onChange={(e) =>
                setNewSvc({
                  ...newSvc,
                  name: e.target.value,
                  slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
                })
              }
              className="rounded-xl border border-black/15 bg-[#f8fafc] px-3 py-2 text-[13px]"
            />
            <input
              type="text"
              required
              placeholder="url-slug"
              value={newSvc.slug}
              onChange={(e) => setNewSvc({ ...newSvc, slug: e.target.value })}
              className="rounded-xl border border-black/15 bg-[#f8fafc] px-3 py-2 text-[13px] font-mono"
            />
          </div>
          <input
            type="text"
            required
            placeholder="Short summary (shown on service cards)"
            value={newSvc.shortDescription}
            onChange={(e) => setNewSvc({ ...newSvc, shortDescription: e.target.value })}
            className="w-full rounded-xl border border-black/15 bg-[#f8fafc] px-3 py-2 text-[13px]"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <textarea
              rows={2}
              placeholder="Full description (optional)"
              value={newSvc.fullDescription}
              onChange={(e) => setNewSvc({ ...newSvc, fullDescription: e.target.value })}
              className="w-full rounded-xl border border-black/15 bg-[#f8fafc] px-3 py-2 text-[13px]"
            />
            <textarea
              rows={2}
              placeholder="Key bullet points (one per line)"
              value={newSvc.featuresText}
              onChange={(e) => setNewSvc({ ...newSvc, featuresText: e.target.value })}
              className="w-full rounded-xl border border-black/15 bg-[#f8fafc] px-3 py-2 text-[13px]"
            />
          </div>
          <AdminImagePicker
            label="Service Image (Optional)"
            value={newSvc.imageUrl}
            onChange={(url) => setNewSvc({ ...newSvc, imageUrl: url })}
            folder="services"
          />
          <button
            type="submit"
            className="rounded-full bg-[#2f78c4] px-5 py-2 text-[13px] font-medium text-white hover:bg-[#1e5fa8]"
          >
            Create Service
          </button>
        </form>
      )}

      {/* Existing Categories & Services */}
      <div className="space-y-5">
        {categories.map((cat) => (
          <CategoryEditorCard
            key={cat.id}
            category={cat}
            editingServiceId={editingServiceId}
            setEditingServiceId={setEditingServiceId}
            onSaveCategory={saveCategory}
            onDeleteCategory={deleteCategory}
            onSaveService={saveService}
            onDeleteService={deleteService}
          />
        ))}
      </div>
    </div>
  );
}

function CategoryEditorCard({
  category,
  editingServiceId,
  setEditingServiceId,
  onSaveCategory,
  onDeleteCategory,
  onSaveService,
  onDeleteService,
}: {
  category: ServiceCategoryDto;
  editingServiceId: string | null;
  setEditingServiceId: React.Dispatch<React.SetStateAction<string | null>>;
  onSaveCategory: (catId: string, payload: Partial<ServiceCategoryDto>) => Promise<void>;
  onDeleteCategory: (cat: ServiceCategoryDto) => Promise<void>;
  onSaveService: (svcId: string, payload: Partial<ServiceDto>) => Promise<void>;
  onDeleteService: (svc: ServiceDto) => Promise<void>;
}) {
  const [name, setName] = useState(category.name);
  const [tagline, setTagline] = useState(category.tagline);
  const [headline, setHeadline] = useState(category.headline);
  const [description, setDescription] = useState(category.description);
  const [heroImageUrl, setHeroImageUrl] = useState(category.heroImageUrl || '');

  useEffect(() => {
    setName(category.name);
    setTagline(category.tagline);
    setHeadline(category.headline);
    setDescription(category.description);
    setHeroImageUrl(category.heroImageUrl || '');
  }, [category]);

  return (
    <div className="rounded-[24px] border border-black/7 bg-white p-6 space-y-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/6 pb-4">
        <div className="flex items-center gap-3">
          <span
            style={{ backgroundColor: category.accentColor }}
            className="h-3 w-3 rounded-full shrink-0"
          />
          <div>
            <span className="font-mono text-[11px] text-[#0066cc]">/solutions/{category.slug}</span>
            <h3 className="text-[18px] font-semibold text-[#1d1d1f]">{category.name}</h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void onSaveCategory(category.id, { isActive: !category.isActive })}
            className={`rounded-full px-3 py-1.5 text-[12px] font-medium ${
              category.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-600'
            }`}
          >
            {category.isActive ? 'Visible on Site' : 'Hidden'}
          </button>
          <button
            type="button"
            onClick={() =>
              void onSaveCategory(category.id, {
                name,
                tagline,
                headline,
                description,
                heroImageUrl: heroImageUrl.trim() || null,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-full bg-[#2f78c4] px-4 py-1.5 text-[12px] font-medium text-white hover:bg-[#1e5fa8]"
          >
            <Save className="h-3.5 w-3.5" />
            Save Category
          </button>
          <button
            type="button"
            onClick={() => void onDeleteCategory(category)}
            aria-label={`Delete ${category.name}`}
            className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-[12px] font-medium text-red-600 hover:bg-red-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      </div>

      {/* Category Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[13px]">
        <div>
          <label className="block text-[10px] font-semibold uppercase text-[#6e6e73] mb-1">
            Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-black/15 bg-[#f8fafc] px-3 py-2 focus:border-[#2f78c4] focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold uppercase text-[#6e6e73] mb-1">
            Tagline
          </label>
          <input
            type="text"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            className="w-full rounded-xl border border-black/15 bg-[#f8fafc] px-3 py-2 focus:border-[#2f78c4] focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold uppercase text-[#6e6e73] mb-1">
            Headline
          </label>
          <input
            type="text"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            className="w-full rounded-xl border border-black/15 bg-[#f8fafc] px-3 py-2 focus:border-[#2f78c4] focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold uppercase text-[#6e6e73] mb-1">
            Description
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-black/15 bg-[#f8fafc] px-3 py-2 focus:border-[#2f78c4] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <AdminImagePicker
        label="Category Hero / Card Image"
        value={heroImageUrl}
        onChange={setHeroImageUrl}
        folder="categories"
      />

      {/* Services Inside Category */}
      <div className="space-y-2.5 pt-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#86868b]">
          Services ({category.services.length})
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
          {category.services.map((svc) => (
            <ServiceItemEditor
              key={svc.id}
              service={svc}
              isEditing={editingServiceId === svc.id}
              onToggleEdit={() =>
                setEditingServiceId((prev) => (prev === svc.id ? null : svc.id))
              }
              onSave={async (payload) => {
                await onSaveService(svc.id, payload);
                setEditingServiceId(null);
              }}
              onDelete={() => onDeleteService(svc)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function ServiceItemEditor({
  service,
  isEditing,
  onToggleEdit,
  onSave,
  onDelete,
}: {
  service: ServiceDto;
  isEditing: boolean;
  onToggleEdit: () => void;
  onSave: (payload: Partial<ServiceDto>) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [name, setName] = useState(service.name);
  const [shortDescription, setShortDescription] = useState(service.shortDescription);
  const [fullDescription, setFullDescription] = useState(service.fullDescription);
  const [featuresText, setFeaturesText] = useState((service.features ?? []).join('\n'));
  const [benefitsText, setBenefitsText] = useState((service.benefits ?? []).join('\n'));
  const [imageUrl, setImageUrl] = useState(service.imageUrl || '');

  useEffect(() => {
    setName(service.name);
    setShortDescription(service.shortDescription);
    setFullDescription(service.fullDescription);
    setFeaturesText((service.features ?? []).join('\n'));
    setBenefitsText((service.benefits ?? []).join('\n'));
    setImageUrl(service.imageUrl || '');
  }, [service]);

  return (
    <div className="rounded-2xl border border-black/7 bg-[#f8fafc] hover:border-[#0071e3]/35 p-4 transition-all">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          {service.imageUrl && (
            <div className="h-11 w-14 shrink-0 overflow-hidden rounded-lg border border-black/10 bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={service.imageUrl} alt={service.name} className="h-full w-full object-cover" />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-[14px] font-semibold text-[#1d1d1f] truncate">{service.name}</p>
            <p className="mt-0.5 text-[12px] text-[#6e6e73] line-clamp-2">{service.shortDescription}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => void onSave({ isActive: !service.isActive })}
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
              service.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-600'
            }`}
          >
            {service.isActive ? 'Active' : 'Hidden'}
          </button>
          <button
            type="button"
            onClick={onToggleEdit}
            aria-label={`Edit ${service.name}`}
            className="p-1.5 rounded-lg text-[#1d1d1f] hover:bg-black/6"
          >
            {isEditing ? <X className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => void onDelete()}
            aria-label={`Delete ${service.name}`}
            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <AdminEditModal
        open={isEditing}
        title={`Edit Service · ${service.name}`}
        subtitle="Changes sync directly to the live Services pages after saving."
        onClose={onToggleEdit}
      >
        <div className="space-y-3 text-[13px]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] mb-1">
                Service Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Service Name"
                className="w-full rounded-xl border border-black/15 bg-[#fbfbfd] px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] mb-1">
                Short Summary
              </label>
              <input
                type="text"
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Short summary"
                className="w-full rounded-xl border border-black/15 bg-[#fbfbfd] px-3.5 py-2 text-[13px] text-[#1d1d1f] focus:border-[#0071e3] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] mb-1">
              Full Description
            </label>
            <textarea
              rows={3}
              value={fullDescription}
              onChange={(e) => setFullDescription(e.target.value)}
              placeholder="Full description"
              className="w-full rounded-xl border border-black/15 bg-[#fbfbfd] px-3.5 py-2 text-[13px] leading-relaxed text-[#1d1d1f] focus:border-[#0071e3] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] mb-1">
                Features (one per line)
              </label>
              <textarea
                rows={4}
                value={featuresText}
                onChange={(e) => setFeaturesText(e.target.value)}
                placeholder="Features (one per line)"
                className="w-full rounded-xl border border-black/15 bg-[#fbfbfd] px-3.5 py-2 text-[13px] leading-relaxed text-[#1d1d1f] focus:border-[#0071e3] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73] mb-1">
                Benefits (one per line)
              </label>
              <textarea
                rows={4}
                value={benefitsText}
                onChange={(e) => setBenefitsText(e.target.value)}
                placeholder="Benefits (one per line)"
                className="w-full rounded-xl border border-black/15 bg-[#fbfbfd] px-3.5 py-2 text-[13px] leading-relaxed text-[#1d1d1f] focus:border-[#0071e3] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <AdminImagePicker
            label="Service Card Image"
            value={imageUrl}
            onChange={setImageUrl}
            folder="services"
          />

          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onToggleEdit}
              className="rounded-full border border-black/15 px-4 py-1.5 text-[12.5px] font-medium text-[#6e6e73] hover:bg-black/5"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() =>
                void onSave({
                  name: name.trim(),
                  shortDescription: shortDescription.trim(),
                  fullDescription: fullDescription.trim(),
                  imageUrl: imageUrl.trim() || null,
                  features: featuresText
                    .split('\n')
                    .map((s) => s.trim())
                    .filter(Boolean),
                  benefits: benefitsText
                    .split('\n')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] px-5 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#0077ed]"
            >
              <Save className="h-3.5 w-3.5" />
              Save Service
            </button>
          </div>
        </div>
      </AdminEditModal>
    </div>
  );
}
