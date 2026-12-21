'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { BarChart3, Briefcase, FileText, Image as ImageIcon, Mail, Users } from 'lucide-react';
import { adminFetch } from '@/lib/api';

interface OverviewResponse {
  summary: {
    totalLeads: number;
    leadsLast30Days: number;
    leadsLast7Days: number;
    totalServices: number;
    totalCategories: number;
    totalSubscribers: number;
    totalPages: number;
    totalMedia: number;
  };
  leadsByStatus: Array<{ id: string; code: string; label: string; colorHex: string; count: number }>;
  topRequestedServices: Array<{ serviceId: string; serviceName: string; count: number }>;
  recentLeads: Array<{
    id: string;
    referenceCode: string;
    fullName: string;
    companyName: string | null;
    email: string;
    createdAt: string;
    status: { label: string; colorHex: string };
    services: Array<{ service: { name: string } }>;
  }>;
}

export function OverviewTab({ onOpenLeads }: { onOpenLeads: () => void }) {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    adminFetch<OverviewResponse>('/api/v1/admin/analytics/overview')
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load analytics'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-[14px] text-[#6e6e73]">Loading live PostgreSQL analytics...</p>;
  }
  if (error || !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-[13px] text-red-700">
        {error || 'Unable to load dashboard analytics.'}
      </div>
    );
  }

  const maxStatus = Math.max(1, ...data.leadsByStatus.map((s) => s.count));

  const kpis = [
    { label: 'Total Leads', value: data.summary.totalLeads, sub: `${data.summary.leadsLast7Days} in last 7 days`, icon: Users },
    { label: '30-Day Inquiries', value: data.summary.leadsLast30Days, sub: 'Live PostgreSQL records', icon: BarChart3 },
    { label: 'Active Services', value: data.summary.totalServices, sub: `Across ${data.summary.totalCategories} categories`, icon: Briefcase },
    { label: 'Newsletter Subscribers', value: data.summary.totalSubscribers, sub: 'Opted-in contacts', icon: Mail },
    { label: 'Website Pages', value: data.summary.totalPages, sub: 'Editable without code', icon: FileText },
    { label: 'Media Assets', value: data.summary.totalMedia, sub: 'Uploaded files', icon: ImageIcon },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 14, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.38, delay: idx * 0.045, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -2 }}
              className="rounded-2xl border border-black/7 bg-white p-5 transition-shadow hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <p className="text-[12px] font-medium text-[#6e6e73]">{kpi.label}</p>
                <Icon className="h-4 w-4 text-[#0066cc]" />
              </div>
              <p className="mt-2 text-[30px] font-semibold tracking-[-0.03em] text-[#1d1d1f]">
                {kpi.value}
              </p>
              <p className="mt-1 text-[12px] text-[#86868b]">{kpi.sub}</p>
            </motion.div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Leads by Status */}
        <div className="lg:col-span-6 rounded-2xl border border-black/7 bg-white p-6">
          <h3 className="text-[16px] font-semibold text-[#1d1d1f] mb-4">Leads by Pipeline Stage</h3>
          <div className="space-y-3">
            {data.leadsByStatus.map((row) => (
              <div key={row.id}>
                <div className="flex justify-between text-[13px] mb-1">
                  <span className="font-medium text-[#1d1d1f]">{row.label}</span>
                  <span className="text-[#6e6e73] font-mono">{row.count}</span>
                </div>
                <div className="h-2 rounded-full bg-[#f4f6f9] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.round((row.count / maxStatus) * 100)}%` }}
                    transition={{ duration: 0.6, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
                    style={{
                      backgroundColor: row.colorHex,
                    }}
                    className="h-full rounded-full"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Requested Services */}
        <div className="lg:col-span-6 rounded-2xl border border-black/7 bg-white p-6">
          <h3 className="text-[16px] font-semibold text-[#1d1d1f] mb-4">Most Requested Services</h3>
          {data.topRequestedServices.length === 0 ? (
            <p className="text-[13px] text-[#6e6e73]">
              No service inquiry data recorded yet. Submit a lead via the Contact form to see live service demand.
            </p>
          ) : (
            <div className="space-y-3">
              {data.topRequestedServices.map((svc) => (
                <div
                  key={svc.serviceId}
                  className="flex items-center justify-between rounded-xl bg-[#f4f6f9] px-4 py-2.5 text-[13px]"
                >
                  <span className="font-medium text-[#1d1d1f]">{svc.serviceName}</span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[12px] font-semibold text-[#0066cc]">
                    {svc.count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Inquiries */}
      <div className="rounded-2xl border border-black/7 bg-white p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[16px] font-semibold text-[#1d1d1f]">Recent Inquiries</h3>
          <button
            type="button"
            onClick={onOpenLeads}
            className="text-[13px] font-medium text-[#0066cc] hover:underline"
          >
            Manage all leads
          </button>
        </div>
        {data.recentLeads.length === 0 ? (
          <p className="text-[13px] text-[#6e6e73]">No customer inquiries recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-black/7 text-[11px] uppercase tracking-[0.08em] text-[#86868b]">
                  <th className="py-2.5 pr-4">Reference</th>
                  <th className="py-2.5 pr-4">Contact</th>
                  <th className="py-2.5 pr-4">Solutions</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {data.recentLeads.map((lead) => (
                  <tr key={lead.id}>
                    <td className="py-3 pr-4 font-mono text-[12px] font-medium">{lead.referenceCode}</td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-[#1d1d1f]">{lead.fullName}</p>
                      <p className="text-[11px] text-[#6e6e73]">{lead.companyName || lead.email}</p>
                    </td>
                    <td className="py-3 pr-4 text-[#6e6e73]">
                      {lead.services.map((s) => s.service.name).join(', ')}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        style={{ color: lead.status.colorHex }}
                        className="inline-block rounded-full bg-[#f4f6f9] px-2.5 py-0.5 text-[11px] font-semibold"
                      >
                        {lead.status.label}
                      </span>
                    </td>
                    <td className="py-3 text-[#6e6e73] whitespace-nowrap">
                      {new Date(lead.createdAt).toLocaleDateString('en-IN')}
                    </td>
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
