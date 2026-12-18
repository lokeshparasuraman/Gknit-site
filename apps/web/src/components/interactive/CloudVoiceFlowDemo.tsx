'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { GitBranch, Megaphone, Network, PhoneCall } from 'lucide-react';

const VOICE_ROUTES = [
  {
    id: 'sales',
    keyLabel: 'Press 1',
    title: 'Sales Queue',
    detail: 'Routes caller via SIP Trunk to available sales specialist with instant CRM screen-pop and call recording.',
    nodes: ['Virtual DID Number', 'Multilingual IVR', 'Round-Robin Sales Desk', 'Call Recording & CRM Log'],
  },
  {
    id: 'support',
    keyLabel: 'Press 2',
    title: 'Priority Support',
    detail: 'Matches existing customer number automatically and places caller in the dedicated technical queue.',
    nodes: ['Virtual DID Number', 'Caller ID Lookup', 'Skill-Based CCaaS Queue', 'Ticket Activity Sync'],
  },
  {
    id: 'afterhours',
    keyLabel: 'After Hours',
    title: 'Smart Callback & WhatsApp',
    detail: 'Outside business hours, greets caller professionally, captures callback intent, and dispatches instant WhatsApp acknowledgement.',
    nodes: ['Time-Rule Router', 'Professional Voice Greeting', 'Missed-Call Capture', 'Automated WhatsApp Reply'],
  },
  {
    id: 'broadcast',
    keyLabel: 'Outbound',
    title: 'Bulk Voice Notification',
    detail: 'Delivers clear scheduled voice reminders in Tamil or English with keypad confirmation transfer.',
    nodes: ['Verified Campaign List', 'SIP Trunk Gateway', 'Regional Voice Prompt', 'Keypad Response Report'],
  },
];

export function CloudVoiceFlowDemo() {
  const [selectedId, setSelectedId] = useState(VOICE_ROUTES[0].id);
  const current = VOICE_ROUTES.find((r) => r.id === selectedId) ?? VOICE_ROUTES[0];
  const icons = [PhoneCall, GitBranch, Network, Megaphone];

  return (
    <div className="mx-auto max-w-[1000px] rounded-[28px] border border-white/10 bg-white/4 backdrop-blur-xl p-6 sm:p-8 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <p className="text-[11px] uppercase tracking-[0.14em] text-teal-300 font-medium">
            Interactive Architecture Preview
          </p>
          <h3 className="mt-1 text-[18px] font-semibold text-white">
            Explore Cloud Telephony &amp; IVR Signal Flow
          </h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {VOICE_ROUTES.map((route) => {
            const active = route.id === current.id;
            return (
              <button
                key={route.id}
                type="button"
                onClick={() => setSelectedId(route.id)}
                className={`rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors ${
                  active
                    ? 'bg-teal-400 text-[#1d1d1f]'
                    : 'bg-white/7 text-white/75 hover:bg-white/14 hover:text-white'
                }`}
              >
                {route.keyLabel} · {route.title}
              </button>
            );
          })}
        </div>
      </div>

      <p className="mt-5 text-[14px] text-white/70 leading-relaxed">{current.detail}</p>

      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {current.nodes.map((node, index) => {
          const Icon = icons[index % icons.length];
          return (
            <motion.div
              key={`${current.id}-${node}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.06 }}
              className="rounded-2xl border border-white/10 bg-[#071126]/80 p-4"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-semibold tracking-[0.14em] text-teal-300">
                  STAGE 0{index + 1}
                </span>
                <Icon className="h-4 w-4 text-sky-300" />
              </div>
              <p className="text-[14px] font-medium text-white">{node}</p>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
