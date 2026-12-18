'use client';

import React, { useRef, useState } from 'react';
import { Image as ImageIcon, Upload, X } from 'lucide-react';
import { adminFetch } from '@/lib/api';

interface MediaAssetItem {
  id: string;
  originalName: string;
  publicUrl: string;
  storagePath: string;
  mimeType: string;
}

const BUILTIN_IMAGES = [
  { label: 'Team — Digital Growth', url: '/images/human-digital-growth.jpg' },
  { label: 'Team — WhatsApp API', url: '/images/human-whatsapp-automation.jpg' },
  { label: 'Team — Cloud Voice', url: '/images/human-cloud-voice.jpg' },
  { label: 'Team — CRM & Growth', url: '/images/human-crm-growth.jpg' },
  { label: '2027 Flagship Skyline', url: '/images/v2027-hero-flagship.jpg' },
  { label: 'Digital Growth 3D', url: '/images/card-digital-growth.jpg' },
  { label: 'WhatsApp Relay Core', url: '/images/card-whatsapp-automation.jpg' },
  { label: 'Cloud Voice Waves', url: '/images/v2027-cloud-telephony.jpg' },
  { label: 'Cloud Voice Skybridge', url: '/images/card-cloud-voice.jpg' },
  { label: 'CRM Growth Columns', url: '/images/card-crm-growth.jpg' },
  { label: 'Web & Spatial UI', url: '/images/v2027-web-ecommerce.jpg' },
  { label: 'Innovation Pavilion', url: '/images/v2027-innovation-hub.jpg' },
];

interface AdminImagePickerProps {
  label?: string;
  value: string;
  onChange: (nextUrl: string) => void;
  folder?: string;
}

export function AdminImagePicker({
  label = 'Image',
  value,
  onChange,
  folder = 'services',
}: AdminImagePickerProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [libraryAssets, setLibraryAssets] = useState<MediaAssetItem[]>([]);
  const [error, setError] = useState('');

  async function openGallery() {
    const next = !showGallery;
    setShowGallery(next);
    if (next) {
      try {
        const res = await adminFetch<{ assets: MediaAssetItem[] }>('/api/v1/admin/media');
        setLibraryAssets(res.assets.filter((a) => a.mimeType.startsWith('image/')));
      } catch {
        // ignore if media permission unavailable
      }
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const form = new FormData();
      form.append('folder', folder);
      form.append('altText', file.name);
      form.append('file', file);
      const res = await adminFetch<{ asset: MediaAssetItem }>('/api/v1/admin/media/upload', {
        method: 'POST',
        body: form,
      });
      // Prefer same-origin /uploads/... path so it works across localhost, LAN, and production
      const url = res.asset.storagePath
        ? `/uploads/${res.asset.storagePath}`
        : res.asset.publicUrl;
      onChange(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  return (
    <div className="space-y-2">
      <label className="block text-[10px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
        {label}
      </label>

      <div className="flex flex-wrap items-center gap-2.5">
        {/* Live Thumbnail */}
        <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-xl border border-black/10 bg-[#f4f6f9] flex items-center justify-center">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt={label} className="h-full w-full object-cover" />
          ) : (
            <ImageIcon className="h-4 w-4 text-[#86868b]" />
          )}
        </div>

        {/* URL Input */}
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/images/... or upload image"
          className="flex-1 min-w-[160px] rounded-xl border border-black/15 bg-white px-3 py-2 text-[12px] font-mono focus:border-[#2f78c4] focus:outline-none"
        />

        {/* Upload Button */}
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/svg+xml"
          onChange={(e) => void handleFileChange(e)}
          className="hidden"
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#2f78c4] px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-[#1e5fa8] disabled:opacity-60 transition-colors"
        >
          <Upload className="h-3.5 w-3.5" />
          <span>{uploading ? 'Uploading...' : 'Upload'}</span>
        </button>

        {/* Choose from Library */}
        <button
          type="button"
          onClick={() => void openGallery()}
          className="inline-flex items-center gap-1.5 rounded-full border border-black/15 bg-white px-3 py-1.5 text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f4f6f9] transition-colors"
        >
          <ImageIcon className="h-3.5 w-3.5 text-[#0066cc]" />
          <span>Gallery</span>
        </button>

        {/* Clear Button */}
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Clear image"
            title="Remove image"
            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {error && <p className="text-[11px] text-red-600">{error}</p>}

      {showGallery && (
        <div className="rounded-2xl border border-black/8 bg-white p-3.5 space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6e6e73]">
              Select Website or Uploaded Image
            </span>
            <button
              type="button"
              onClick={() => setShowGallery(false)}
              className="text-[11px] text-[#0066cc] hover:underline"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
            {libraryAssets.map((asset) => {
              const url = asset.storagePath ? `/uploads/${asset.storagePath}` : asset.publicUrl;
              return (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    onChange(url);
                    setShowGallery(false);
                  }}
                  title={asset.originalName}
                  className={`group relative aspect-[4/3] overflow-hidden rounded-xl border transition-all ${
                    value === url
                      ? 'border-[#2f78c4] ring-2 ring-[#2f78c4]'
                      : 'border-black/10 hover:border-[#2f78c4]'
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt={asset.originalName} className="h-full w-full object-cover" />
                </button>
              );
            })}

            {BUILTIN_IMAGES.map((img) => (
              <button
                key={img.url}
                type="button"
                onClick={() => {
                  onChange(img.url);
                  setShowGallery(false);
                }}
                title={img.label}
                className={`group relative aspect-[4/3] overflow-hidden rounded-xl border transition-all ${
                  value === img.url
                    ? 'border-[#2f78c4] ring-2 ring-[#2f78c4]'
                    : 'border-black/10 hover:border-[#2f78c4]'
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt={img.label} className="h-full w-full object-cover" />
                <span className="absolute inset-x-0 bottom-0 bg-black/60 px-1 py-0.5 text-[9px] text-white truncate">
                  {img.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
