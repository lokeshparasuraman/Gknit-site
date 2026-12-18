'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { BarChart3, Database, Info, Target, Zap } from 'lucide-react';

interface DemoLead {
  id: string;
  account: string;
  channel: 'Meta Lead Ad' | 'WhatsApp Bot' | 'Cloud IVR' | 'Website Inquiry';
  solution: string;
  stage: 'New' | 'Qualified' | 'Proposal' | 'Booked';
  owner: string;
}

const DEMO_PIPELINE: DemoLead[] = [
  {
    id: 'DEMO-101',
    account: 'Sample Retail Group',
    channel: 'Meta Lead Ad',
    solution: 'LeadMithra CRM + WhatsApp API',
    stage: 'Qualified',
    owner: 'Sales Desk A',
  },
  {
    id: 'DEMO-102',
    account: 'Sample Financial Advisory',
    channel: 'Cloud IVR',
    solution: 'Cloud Telephony + IVR Routing',
    stage: 'Booked',
    owner: 'Solutions Team',
  },
  {
    id: 'DEMO-103',
    account: 'Sample Manufacturing Co.',
    channel: 'Website Inquiry',
    solution: 'Custom Software + SIP Trunk',
    stage: 'Proposal',
    owner: 'Enterprise Desk',
  },
  {
    id: 'DEMO-104',
    account: 'Sample D2C Apparel',
    channel: 'WhatsApp Bot',
    solution: 'Ecommerce + Automated Follow-up',
    stage: 'New',
    owner: 'Digital Growth',
  },
];

const STAGES: Array<'All' | DemoLead['stage']> = ['All', 'New', 'Qualified', 'Proposal', 'Booked'];

const STAGE_BARS = [
  { label: 'Captured', pct: 100, color: '#2f78c4' },
  { label: 'Qualified', pct: 74, color: '#0ea5a4' },
  { label: 'Proposal', pct: 52, color: '#4f46e5' },
  { label: 'Consultation', pct: 38, color: '#10b981' },
];

export function CrmPipelineDemo() {
  const [stageFilter, setStageFilter] = useState<'All' | DemoLead['stage']>('All');

  const visibleLeads =
    stageFilter === 'All'
      ? DEMO_PIPELINE
      : DEMO_PIPELINE.filter((lead) => lead.stage === stageFilter);

  return (
    <div className="mx-auto max-w-[1080px] rounded-[32px] border border-black/8 bg-white p-6 sm:p-8 shadow-[0_24px_70px_rgba(0,0,0,0.06)] text-left">
      {/* Explicit Demo Banner — Clearly distinguishes demonstration from connected integrations */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-6 border-b border-black/8">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#f4f6f9] px-3 py-1 text-[11px] font-medium text-[#1d1d1f]">
            <Info className="h-3.5 w-3.5 text-[#0066cc]" />
            <span>Interactive CRM Preview · Illustrative Sample Data (Not Live Client Data)</span>
          </div>
          <h3 className="mt-2 text-[20px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
            LeadMithra CRM &amp; Multi-Channel Pipeline View
          </h3>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STAGES.map((stage) => (
            <button
              key={stage}
              type="button"
              onClick={() => setStageFilter(stage)}
              className={`rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors ${
                stageFilter === stage
                  ? 'bg-[#000048] text-white'
                  : 'bg-[#f4f6f9] text-[#6e6e73] hover:text-[#1d1d1f]'
              }`}
            >
              {stage}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Pipeline Table + Visual Analytics */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-2.5">
          <div className="hidden sm:grid sm:grid-cols-12 px-4 text-[11px] font-medium uppercase tracking-[0.08em] text-[#86868b]">
            <span className="col-span-4">Sample Account</span>
            <span className="col-span-3">Source Channel</span>
            <span className="col-span-3">Solution Scope</span>
            <span className="col-span-2 text-right">Stage</span>
          </div>

          {visibleLeads.map((lead) => (
            <motion.div
              key={lead.id}
              layout
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 rounded-2xl border border-black/6 bg-[#f8fafc] px-4 py-3.5 hover:border-[#2f78c4]/30 transition-colors"
            >
              <div className="sm:col-span-4">
                <p className="text-[14px] font-semibold text-[#1d1d1f]">{lead.account}</p>
                <p className="text-[11px] text-[#86868b]">
                  {lead.id} · {lead.owner}
                </p>
              </div>
              <div className="sm:col-span-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-black/8 px-2.5 py-1 text-[11px] font-medium text-[#1d1d1f]">
                  {lead.channel === 'Meta Lead Ad' ? (
                    <Target className="h-3 w-3 text-[#0066cc]" />
                  ) : (
                    <Zap className="h-3 w-3 text-teal-600" />
                  )}
                  {lead.channel}
                </span>
              </div>
              <div className="sm:col-span-3 text-[12px] text-[#6e6e73]">{lead.solution}</div>
              <div className="sm:col-span-2 sm:text-right">
                <span className="inline-block rounded-full bg-[#2f78c4]/10 px-2.5 py-1 text-[11px] font-semibold text-[#0066cc]">
                  {lead.stage}
                </span>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Visual Pipeline Illustration */}
        <div className="lg:col-span-4 rounded-2xl bg-[#f4f6f9] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <p className="text-[13px] font-semibold text-[#1d1d1f]">Pipeline Progression</p>
              <BarChart3 className="h-4 w-4 text-[#0066cc]" />
            </div>

            <div className="space-y-4">
              {STAGE_BARS.map((bar) => (
                <div key={bar.label}>
                  <div className="flex items-center justify-between text-[12px] mb-1.5">
                    <span className="font-medium text-[#1d1d1f]">{bar.label}</span>
                    <span className="text-[#6e6e73]">Demo Stage</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-black/7 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      whileInView={{ width: `${bar.pct}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                      style={{ backgroundColor: bar.color }}
                      className="h-full rounded-full"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-black/8 flex items-start gap-2.5">
            <Database className="h-4 w-4 text-[#0066cc] mt-0.5 shrink-0" />
            <p className="text-[11px] text-[#6e6e73] leading-relaxed">
              Live deployments connect directly to LeadMithra CRM, Meta Lead Ads webhooks, WhatsApp Business API, and Cloud Voice call logs.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
