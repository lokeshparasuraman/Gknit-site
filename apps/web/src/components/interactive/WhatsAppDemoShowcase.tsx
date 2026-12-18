'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bot, CheckCheck, MessageSquare, Send, Server, Sparkles } from 'lucide-react';

interface Scenario {
  id: string;
  label: string;
  caption: string;
  triggerNode: string;
  routingNode: string;
  outcomeNode: string;
  messages: Array<{ sender: 'customer' | 'bot'; text: string; time: string; tag?: string }>;
}

const SCENARIOS: Scenario[] = [
  {
    id: 'qualify',
    label: 'Lead Qualification Bot',
    caption: 'Instantly greets prospects, captures requirements, and syncs to CRM.',
    triggerNode: 'Inbound WhatsApp Message',
    routingNode: 'Intent & Service Flow',
    outcomeNode: 'Synced to WhatsApp CRM',
    messages: [
      { sender: 'customer', text: 'Hi, we want to automate customer inquiries for our retail outlets.', time: '10:14 AM' },
      {
        sender: 'bot',
        text: 'Welcome to GKNIT Automation. Which capability would you like to explore first?\n1. WhatsApp Business API\n2. Automated Lead Bot\n3. Hosted CRM Inbox',
        time: '10:14 AM',
        tag: 'Interactive Menu',
      },
      { sender: 'customer', text: 'Option 1 and 3 — multi-agent team inbox.', time: '10:15 AM' },
      {
        sender: 'bot',
        text: 'Noted. Your inquiry is logged and assigned to a GKNIT solution specialist. Would you prefer a call today at 4:00 PM IST?',
        time: '10:15 AM',
        tag: 'CRM Synced',
      },
    ],
  },
  {
    id: 'broadcast',
    label: 'Opt-In Broadcast',
    caption: 'Template-approved rich campaigns with one-tap reply routing.',
    triggerNode: 'Segmented Opt-In List',
    routingNode: 'Approved Meta Template',
    outcomeNode: 'Auto-Tag Replies',
    messages: [
      {
        sender: 'bot',
        text: 'New Product Catalog Ready: Explore our updated seasonal collection with instant delivery scheduling.',
        time: '09:00 AM',
        tag: 'Approved Broadcast',
      },
      { sender: 'customer', text: 'Send Brochure', time: '09:04 AM' },
      {
        sender: 'bot',
        text: 'Here is your PDF catalog. Tap below anytime to request wholesale pricing or speak with our desk.',
        time: '09:04 AM',
        tag: 'Instant Asset',
      },
    ],
  },
  {
    id: 'handoff',
    label: 'Hosted CRM Handoff',
    caption: 'Seamless escalation from bot to assigned team executive with full history.',
    triggerNode: 'Priority Keyword Detected',
    routingNode: 'Round-Robin Assignment',
    outcomeNode: 'Live Agent Takeover',
    messages: [
      { sender: 'customer', text: 'We need an enterprise SIP + WhatsApp API proposal for 25 agents.', time: '02:22 PM' },
      {
        sender: 'bot',
        text: 'Routing your request to our Enterprise Solutions Desk with your conversation context attached.',
        time: '02:22 PM',
        tag: 'Smart Escalation',
      },
      {
        sender: 'bot',
        text: 'Karthik (Solutions Specialist) joined the chat: "Hello! I have your 25-agent scope—sharing our architecture plan now."',
        time: '02:23 PM',
        tag: 'Human Agent',
      },
    ],
  },
];

export function WhatsAppDemoShowcase() {
  const [activeId, setActiveId] = useState<string>(SCENARIOS[0].id);
  const scenario = SCENARIOS.find((s) => s.id === activeId) ?? SCENARIOS[0];

  return (
    <div className="mx-auto max-w-[1040px]">
      {/* Scenario Switcher — Cleanly aligned on Mobile, Tablet & PC */}
      <div className="grid grid-cols-1 sm:flex sm:flex-wrap justify-center gap-2 max-w-[360px] sm:max-w-none mx-auto mb-8">
        {SCENARIOS.map((item) => {
          const active = item.id === scenario.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveId(item.id)}
              className={`w-full sm:w-auto rounded-xl sm:rounded-full px-4 py-2.5 sm:py-2 text-[13px] font-medium transition-all ${
                active
                  ? 'bg-[#0071e3] text-white'
                  : 'bg-white/8 text-white/80 hover:bg-white/15 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Hardware & Workflow Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center rounded-[32px] border border-white/10 bg-[#0b0d11] p-6 sm:p-10">
        {/* Left: Workflow Architecture */}
        <div className="lg:col-span-5 text-left space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-300">
            <Sparkles className="h-3 w-3" />
            <span>Interactive Product Demonstration</span>
          </div>

          <p className="text-[15px] leading-relaxed text-white/70">{scenario.caption}</p>

          <div className="space-y-3 pt-2">
            {[
              { step: '01', label: 'Trigger', value: scenario.triggerNode, icon: MessageSquare },
              { step: '02', label: 'Automation Engine', value: scenario.routingNode, icon: Bot },
              { step: '03', label: 'CRM Outcome', value: scenario.outcomeNode, icon: Server },
            ].map((node, idx) => {
              const Icon = node.icon;
              return (
                <motion.div
                  key={`${scenario.id}-${node.step}`}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.35, delay: idx * 0.08 }}
                  className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-white/3 px-4 py-3.5"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.12em] text-white/45">
                      Step {node.step} · {node.label}
                    </p>
                    <p className="text-[14px] font-medium text-white">{node.value}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Right: Precision Minimalist Messaging Interface */}
        <div className="lg:col-span-7">
          <div className="mx-auto max-w-[440px] rounded-[28px] border border-white/15 bg-[#12151c] shadow-2xl overflow-hidden">
            {/* Top Bar */}
            <div className="flex items-center justify-between border-b border-white/10 bg-[#171b24] px-5 py-3.5">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 text-[12px] font-semibold">
                  G
                </div>
                <div className="text-left">
                  <p className="text-[13px] font-semibold text-white">GKNIT Business API</p>
                  <p className="text-[11px] text-emerald-400">Official Cloud Automation · Demo</p>
                </div>
              </div>
              <Send className="h-3.5 w-3.5 text-white/40" />
            </div>

            {/* Message Feed */}
            <div className="min-h-[310px] space-y-3 p-5 text-left">
              <AnimatePresence mode="wait">
                <motion.div
                  key={scenario.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.28 }}
                  className="space-y-3"
                >
                  {scenario.messages.map((msg, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.08, duration: 0.3 }}
                      className={`flex flex-col ${
                        msg.sender === 'customer' ? 'items-start' : 'items-end'
                      }`}
                    >
                      <div
                        className={`max-w-[86%] rounded-2xl px-4 py-2.5 text-[13px] leading-relaxed whitespace-pre-line ${
                          msg.sender === 'customer'
                            ? 'bg-white/8 text-white/90 rounded-tl-sm'
                            : 'bg-[#0f3d2e] text-emerald-50 border border-emerald-400/20 rounded-tr-sm'
                        }`}
                      >
                        {msg.tag && (
                          <span className="mb-1 inline-block rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                            {msg.tag}
                          </span>
                        )}
                        <p>{msg.text}</p>
                        <span className="mt-1 flex items-center justify-end gap-1 text-[10px] text-white/45">
                          {msg.time}
                          {msg.sender === 'bot' && <CheckCheck className="h-3 w-3 text-emerald-400" />}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
