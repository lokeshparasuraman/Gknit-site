'use client';

import React, { useEffect, useState } from 'react';
import { Copy, Plus, Trash2, Upload } from 'lucide-react';
import { adminFetch } from '@/lib/api';

interface MediaItem {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  publicUrl: string;
  folder: string;
  createdAt: string;
}

interface TestimonialItem {
  id: string;
  authorName: string;
  authorRole: string | null;
  companyName: string | null;
  quote: string;
  isPublished: boolean;
}

interface CaseStudyItem {
  id: string;
  slug: string;
  title: string;
  clientName: string;
  industry: string;
  summary: string;
  isPublished: boolean;
}

interface NewsletterItem {
  id: string;
  email: string;
  fullName: string | null;
  status: string;
  createdAt: string;
}

export function ContentTab({
  mode = 'all',
}: {
  mode?: 'all' | 'impacts' | 'media';
}) {
  const showMedia = mode === 'all' || mode === 'media';
  const showImpacts = mode === 'all' || mode === 'impacts';
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [caseStudies, setCaseStudies] = useState<CaseStudyItem[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState('');

  const [newTestimonial, setNewTestimonial] = useState({
    authorName: '',
    authorRole: '',
    companyName: '',
    quote: '',
    isPublished: true,
  });

  const [newCaseStudy, setNewCaseStudy] = useState({
    title: '',
    slug: '',
    clientName: '',
    industry: '',
    summary: '',
    challenge: '',
    solution: '',
    outcome: '',
    isPublished: true,
  });

  async function loadAll() {
    const [m, t, c, n] = await Promise.all([
      adminFetch<{ assets: MediaItem[] }>('/api/v1/admin/media').catch(() => ({ assets: [] })),
      adminFetch<{ items: TestimonialItem[] }>('/api/v1/admin/testimonials').catch(() => ({ items: [] })),
      adminFetch<{ items: CaseStudyItem[] }>('/api/v1/admin/case-studies').catch(() => ({ items: [] })),
      adminFetch<{ items: NewsletterItem[] }>('/api/v1/admin/newsletter').catch(() => ({ items: [] })),
    ]);
    setMedia(m.assets);
    setTestimonials(t.items);
    setCaseStudies(c.items);
    setSubscribers(n.items);
  }

  useEffect(() => {
    void loadAll();
  }, []);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFeedback('');
    try {
      const form = new FormData();
      form.append('folder', 'website');
      form.append('file', file);
      await adminFetch('/api/v1/admin/media/upload', { method: 'POST', body: form });
      setFeedback(`Uploaded ${file.name}.`);
      await loadAll();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function addTestimonial(e: React.FormEvent) {
    e.preventDefault();
    await adminFetch('/api/v1/admin/testimonials', {
      method: 'POST',
      body: JSON.stringify(newTestimonial),
    });
    setNewTestimonial({ authorName: '', authorRole: '', companyName: '', quote: '', isPublished: true });
    setFeedback('Verified testimonial saved.');
    await loadAll();
  }

  async function addCaseStudy(e: React.FormEvent) {
    e.preventDefault();
    await adminFetch('/api/v1/admin/case-studies', {
      method: 'POST',
      body: JSON.stringify(newCaseStudy),
    });
    setNewCaseStudy({
      title: '',
      slug: '',
      clientName: '',
      industry: '',
      summary: '',
      challenge: '',
      solution: '',
      outcome: '',
      isPublished: true,
    });
    setFeedback('Case study created.');
    await loadAll();
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-[13px] text-emerald-700">
          {feedback}
        </div>
      )}

      {/* Media Uploads */}
      {showMedia && (
      <section className="rounded-2xl border border-black/7 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[16px] font-semibold text-[#1d1d1f]">Media Library</h3>
            <p className="text-[12px] text-[#6e6e73]">Upload JPEG, PNG, WebP, SVG, or PDF assets (up to 10 MB).</p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#2f78c4] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#1e5fa8]">
            <Upload className="h-4 w-4" />
            <span>{uploading ? 'Uploading...' : 'Upload Asset'}</span>
            <input type="file" className="hidden" onChange={handleFileUpload} />
          </label>
        </div>

        {media.length === 0 ? (
          <p className="text-[13px] text-[#6e6e73]">No uploaded media assets yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {media.map((asset) => (
              <div key={asset.id} className="rounded-xl border border-black/7 bg-[#f8fafc] p-3.5 text-[12px]">
                <p className="font-semibold text-[#1d1d1f] truncate">{asset.originalName}</p>
                <p className="text-[#6e6e73] mt-0.5">
                  {asset.mimeType} · {Math.round(asset.sizeBytes / 1024)} KB
                </p>
                <div className="mt-3 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(asset.publicUrl);
                      setFeedback('Copied asset URL to clipboard.');
                    }}
                    className="inline-flex items-center gap-1 text-[#0066cc] hover:underline"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy URL
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminFetch(`/api/v1/admin/media/${asset.id}`, { method: 'DELETE' });
                      await loadAll();
                    }}
                    className="text-red-600 hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      )}

      {/* Testimonials */}
      {showImpacts && (
      <section className="rounded-2xl border border-black/7 bg-white p-6 space-y-4">
        <h3 className="text-[16px] font-semibold text-[#1d1d1f]">Verified Client Testimonials</h3>
        <form onSubmit={addTestimonial} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            placeholder="Client Name"
            value={newTestimonial.authorName}
            onChange={(e) => setNewTestimonial({ ...newTestimonial, authorName: e.target.value })}
            className="rounded-xl border border-black/15 px-3 py-2 text-[13px]"
          />
          <input
            type="text"
            placeholder="Role / Title"
            value={newTestimonial.authorRole}
            onChange={(e) => setNewTestimonial({ ...newTestimonial, authorRole: e.target.value })}
            className="rounded-xl border border-black/15 px-3 py-2 text-[13px]"
          />
          <input
            type="text"
            placeholder="Company Name"
            value={newTestimonial.companyName}
            onChange={(e) => setNewTestimonial({ ...newTestimonial, companyName: e.target.value })}
            className="rounded-xl border border-black/15 px-3 py-2 text-[13px]"
          />
          <textarea
            rows={2}
            required
            placeholder="Verified client quote..."
            value={newTestimonial.quote}
            onChange={(e) => setNewTestimonial({ ...newTestimonial, quote: e.target.value })}
            className="sm:col-span-3 rounded-xl border border-black/15 px-3 py-2 text-[13px]"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#000048] px-4 py-2 text-[13px] font-medium text-white hover:bg-black"
          >
            <Plus className="h-4 w-4" />
            Add Testimonial
          </button>
        </form>

        <div className="space-y-2">
          {testimonials.map((t) => (
            <div key={t.id} className="flex items-start justify-between gap-3 rounded-xl bg-[#f8fafc] border border-black/6 p-3.5 text-[13px]">
              <div>
                <p className="font-medium text-[#1d1d1f]">&ldquo;{t.quote}&rdquo;</p>
                <p className="text-[12px] text-[#6e6e73] mt-1">
                  {t.authorName} {t.companyName ? `· ${t.companyName}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await adminFetch(`/api/v1/admin/testimonials/${t.id}`, { method: 'DELETE' });
                  await loadAll();
                }}
                className="text-red-600 p-1"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </section>
      )}

      {/* Case Studies */}
      {showImpacts && (
      <section className="rounded-2xl border border-black/7 bg-white p-6 space-y-4">
        <h3 className="text-[16px] font-semibold text-[#1d1d1f]">Case Studies</h3>
        <form onSubmit={addCaseStudy} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
          <input
            type="text"
            required
            placeholder="Case Study Title"
            value={newCaseStudy.title}
            onChange={(e) =>
              setNewCaseStudy({
                ...newCaseStudy,
                title: e.target.value,
                slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
              })
            }
            className="rounded-xl border border-black/15 px-3 py-2"
          />
          <input
            type="text"
            required
            placeholder="slug"
            value={newCaseStudy.slug}
            onChange={(e) => setNewCaseStudy({ ...newCaseStudy, slug: e.target.value })}
            className="rounded-xl border border-black/15 px-3 py-2 font-mono"
          />
          <input
            type="text"
            required
            placeholder="Client Name"
            value={newCaseStudy.clientName}
            onChange={(e) => setNewCaseStudy({ ...newCaseStudy, clientName: e.target.value })}
            className="rounded-xl border border-black/15 px-3 py-2"
          />
          <input
            type="text"
            required
            placeholder="Industry"
            value={newCaseStudy.industry}
            onChange={(e) => setNewCaseStudy({ ...newCaseStudy, industry: e.target.value })}
            className="rounded-xl border border-black/15 px-3 py-2"
          />
          <input
            type="text"
            required
            placeholder="Short Summary"
            value={newCaseStudy.summary}
            onChange={(e) => setNewCaseStudy({ ...newCaseStudy, summary: e.target.value })}
            className="sm:col-span-2 rounded-xl border border-black/15 px-3 py-2"
          />
          <textarea
            rows={2}
            required
            placeholder="Challenge"
            value={newCaseStudy.challenge}
            onChange={(e) => setNewCaseStudy({ ...newCaseStudy, challenge: e.target.value })}
            className="rounded-xl border border-black/15 px-3 py-2"
          />
          <textarea
            rows={2}
            required
            placeholder="Solution"
            value={newCaseStudy.solution}
            onChange={(e) => setNewCaseStudy({ ...newCaseStudy, solution: e.target.value })}
            className="rounded-xl border border-black/15 px-3 py-2"
          />
          <textarea
            rows={2}
            required
            placeholder="Outcome"
            value={newCaseStudy.outcome}
            onChange={(e) => setNewCaseStudy({ ...newCaseStudy, outcome: e.target.value })}
            className="sm:col-span-2 rounded-xl border border-black/15 px-3 py-2"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#000048] px-4 py-2 text-[13px] font-medium text-white hover:bg-black"
          >
            <Plus className="h-4 w-4" />
            Publish Case Study
          </button>
        </form>

        <div className="space-y-2">
          {caseStudies.map((cs) => (
            <div key={cs.id} className="flex items-center justify-between rounded-xl bg-[#f8fafc] border border-black/6 p-3.5 text-[13px]">
              <div>
                <p className="font-semibold text-[#1d1d1f]">{cs.title}</p>
                <p className="text-[12px] text-[#6e6e73]">
                  {cs.clientName} · {cs.industry}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await adminFetch(`/api/v1/admin/case-studies/${cs.id}`, { method: 'DELETE' });
                  await loadAll();
                }}
                className="text-red-600 p-1"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </section>
      )}

      {/* Newsletter Subscribers */}
      {showMedia && (
      <section className="rounded-2xl border border-black/7 bg-white p-6 space-y-3">
        <h3 className="text-[16px] font-semibold text-[#1d1d1f]">
          Newsletter Subscribers ({subscribers.length})
        </h3>
        {subscribers.length === 0 ? (
          <p className="text-[13px] text-[#6e6e73]">No subscribers yet.</p>
        ) : (
          <div className="divide-y divide-black/6">
            {subscribers.map((sub) => (
              <div key={sub.id} className="py-2.5 flex items-center justify-between text-[13px]">
                <div>
                  <span className="font-medium text-[#1d1d1f]">{sub.email}</span>
                  <span className="ml-2 text-[11px] text-[#6e6e73]">
                    {new Date(sub.createdAt).toLocaleDateString('en-IN')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await adminFetch(`/api/v1/admin/newsletter/${sub.id}`, { method: 'DELETE' });
                    await loadAll();
                  }}
                  className="text-[12px] text-red-600 hover:underline"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
      )}
    </div>
  );
}
