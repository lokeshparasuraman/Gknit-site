'use client';

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { AppleButton } from '@/components/ui/AppleButton';

interface AssessmentQuestion {
  id: string;
  pillar: string;
  serviceSlug: string;
  question: string;
  options: {
    label: string;
    detail: string;
    score: number;
  }[];
}

const QUESTIONS: AssessmentQuestion[] = [
  {
    id: 'digital-core',
    pillar: 'Digital Growth & Web',
    serviceSlug: 'digital-growth',
    question: 'How does your current website, ecommerce, or mobile presence perform?',
    options: [
      {
        label: 'Outdated or brochure-only website',
        detail: 'Limited mobile speed, no integrated inquiry routing or online commerce.',
        score: 1,
      },
      {
        label: 'Functional website, separate tools',
        detail: 'Decent design, but disconnected from WhatsApp, CRM, or payment workflows.',
        score: 2,
      },
      {
        label: 'Modern, fast & integrated digital core',
        detail: 'High-speed web/app architecture synced cleanly with sales and operations.',
        score: 3,
      },
    ],
  },
  {
    id: 'whatsapp',
    pillar: 'WhatsApp Automation',
    serviceSlug: 'whatsapp-automation',
    question: 'How does your team manage customer conversations on WhatsApp today?',
    options: [
      {
        label: 'Personal phones or single-device app',
        detail: 'Manual replies, after-hours delays, and no centralized chat history.',
        score: 1,
      },
      {
        label: 'Basic quick replies & manual broadcasts',
        detail: 'Some templates in place, but no automated lead qualification or CRM sync.',
        score: 2,
      },
      {
        label: 'Official WhatsApp Business API & workflows',
        detail: 'Multi-agent shared inbox, automated flows, and real-time backend alerts.',
        score: 3,
      },
    ],
  },
  {
    id: 'voice',
    pillar: 'Cloud Voice & Telephony',
    serviceSlug: 'cloud-voice',
    question: 'How are incoming business calls and department routing handled?',
    options: [
      {
        label: 'Standard SIM numbers or legacy desk phones',
        detail: 'Busy lines during peak hours, no call recording or missed-call tracking.',
        score: 1,
      },
      {
        label: 'Basic forwarding without analytics',
        detail: 'Calls reach staff, but lack multilingual IVR and CRM logging.',
        score: 2,
      },
      {
        label: 'Cloud Telephony (CCaaS), IVR & SIP',
        detail: 'Smart routing, automatic recording, and instant missed-call follow-up.',
        score: 3,
      },
    ],
  },
  {
    id: 'crm',
    pillar: 'CRM & Lead Intelligence',
    serviceSlug: 'crm-lead-management',
    question: 'How do you capture and track leads from Meta Ads, web forms, and calls?',
    options: [
      {
        label: 'Spreadsheets, diaries, or manual follow-ups',
        detail: 'High risk of lead leakage and unclear marketing ROI.',
        score: 1,
      },
      {
        label: 'Basic CRM with manual CSV imports',
        detail: 'Leads enter eventually, but follow-up speed and attribution lag.',
        score: 2,
      },
      {
        label: 'Automated multi-channel CRM pipeline',
        detail: 'Instant webhook capture into LeadMithra CRM with live conversion analytics.',
        score: 3,
      },
    ],
  },
];

const APPLE_EASE = [0.22, 1, 0.36, 1] as const;

export function DigitalReadinessAssessment() {
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const isComplete = stepIndex >= QUESTIONS.length;
  const currentQuestion = QUESTIONS[stepIndex];

  const evaluation = useMemo(() => {
    const scores = QUESTIONS.map((q) => ({
      ...q,
      score: answers[q.id] ?? 1,
    }));
    const total = scores.reduce((sum, item) => sum + item.score, 0);
    const maxScore = QUESTIONS.length * 3;
    const percentage = Math.round((total / maxScore) * 100);

    let tier: string;
    let headline: string;
    let summary: string;

    if (percentage <= 50) {
      tier = 'Stage 1 · Foundation';
      headline = 'High-impact automation opportunities ahead.';
      summary =
        'Your business is likely losing time and qualified inquiries across manual handoffs. Connecting WhatsApp Business API, Cloud Voice, and LeadMithra CRM can unlock immediate operational clarity.';
    } else if (percentage <= 80) {
      tier = 'Stage 2 · Connected Growth';
      headline = 'Strong foundation — ready for unified orchestration.';
      summary =
        'You have key digital channels active, but bridging data silos between web, messaging, voice, and CRM will accelerate response speed and commercial visibility.';
    } else {
      tier = 'Stage 3 · Autonomous Enterprise';
      headline = 'Advanced digital core — ready for bespoke optimization.';
      summary =
        'Your core operations are well structured. Focus next on custom software workflows, real-time sales intelligence, and AI-assisted customer experiences.';
    }

    const priorities = [...scores].sort((a, b) => a.score - b.score).slice(0, 2);

    return {
      percentage,
      tier,
      headline,
      summary,
      priorities,
      primaryRecommendedSlug: priorities[0]?.serviceSlug ?? 'digital-growth',
    };
  }, [answers]);

  function handleAnswer(questionId: string, score: number) {
    setAnswers((prev) => ({ ...prev, [questionId]: score }));
    setStepIndex((prev) => prev + 1);
  }

  function handleReset() {
    setAnswers({});
    setStepIndex(0);
  }

  const progressPct = isComplete
    ? 100
    : Math.round((stepIndex / QUESTIONS.length) * 100);

  return (
    <div className="rounded-[28px] border border-[#c7c7cc] bg-[#f5f5f7] p-6 sm:p-10 shadow-[0_12px_40px_rgba(0,0,0,0.06)]">
      {/* Header + Progress Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-[#d2d2d7]">
        <div>
          <span className="inline-flex items-center rounded-full border border-[#d2d2d7] bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0066cc]">
            Readiness Check
          </span>
          <h3 className="mt-2.5 text-[24px] sm:text-[28px] font-semibold tracking-[-0.025em] text-[#1d1d1f]">
            Digital &amp; Automation Readiness Assessment
          </h3>
        </div>
        <div className="w-full sm:w-52 rounded-2xl border border-[#d2d2d7] bg-white px-4 py-3">
          <div className="flex items-center justify-between text-[11.5px] font-medium text-[#424245] mb-2">
            <span>{isComplete ? 'Complete' : `Question ${stepIndex + 1} of ${QUESTIONS.length}`}</span>
            <span className="font-semibold text-[#1d1d1f]">{progressPct}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#e5e5ea] overflow-hidden">
            <motion.div
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.35, ease: APPLE_EASE }}
              className="h-full rounded-full bg-[#0071e3]"
            />
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="mt-7">
        <AnimatePresence mode="wait">
          {!isComplete && currentQuestion ? (
            <motion.div
              key={currentQuestion.id}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.24, ease: APPLE_EASE }}
            >
              <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#6e6e73]">
                Pillar 0{stepIndex + 1} · {currentQuestion.pillar}
              </p>
              <h4 className="mt-2 text-[20px] sm:text-[24px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
                {currentQuestion.question}
              </h4>

              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                {currentQuestion.options.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => handleAnswer(currentQuestion.id, opt.score)}
                    className="group text-left rounded-2xl border border-[#b8b8c2] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.03)] transition-all hover:border-[#0071e3] hover:shadow-[0_12px_28px_rgba(0,113,227,0.12)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#c7c7cc] bg-[#f5f5f7] text-[12px] font-semibold text-[#1d1d1f] group-hover:border-[#0071e3] group-hover:bg-[#0071e3] group-hover:text-white transition-colors">
                        {opt.score}
                      </span>
                      <span className="text-[12px] font-medium text-[#0071e3] opacity-0 group-hover:opacity-100 transition-opacity">
                        Select →
                      </span>
                    </div>
                    <p className="mt-3.5 text-[15.5px] font-semibold text-[#1d1d1f] leading-snug">
                      {opt.label}
                    </p>
                    <p className="mt-1.5 text-[13px] text-[#52525b] leading-relaxed">
                      {opt.detail}
                    </p>
                  </button>
                ))}
              </div>

              {stepIndex > 0 && (
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                    className="text-[13px] font-medium text-[#6e6e73] hover:text-[#1d1d1f]"
                  >
                    ← Previous question
                  </button>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="assessment-result"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: APPLE_EASE }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
            >
              <div className="lg:col-span-5 rounded-[24px] bg-[#1d1d1f] text-white p-7">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2997ff]">
                  {evaluation.tier}
                </p>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-[52px] font-semibold tracking-[-0.04em] leading-none">
                    {evaluation.percentage}
                  </span>
                  <span className="text-[18px] text-white/60">/ 100</span>
                </div>
                <p className="mt-3 text-[18px] font-semibold tracking-[-0.015em] text-white">
                  {evaluation.headline}
                </p>
                <p className="mt-2 text-[13px] leading-relaxed text-white/70">
                  {evaluation.summary}
                </p>
              </div>

              <div className="lg:col-span-7 space-y-5">
                <div>
                  <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#6e6e73]">
                    Recommended GKNIT Priorities
                  </p>
                  <div className="mt-3 space-y-3">
                    {evaluation.priorities.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-start justify-between gap-4 rounded-2xl border border-black/8 bg-[#f4f6f9] p-4"
                      >
                        <div className="flex items-start gap-3">
                          <CheckCircle2 className="h-5 w-5 text-[#0066cc] shrink-0 mt-0.5" />
                          <div>
                            <p className="text-[15px] font-semibold text-[#1d1d1f]">
                              {item.pillar}
                            </p>
                            <p className="mt-0.5 text-[13px] text-[#6e6e73]">
                              Current readiness score: {item.score}/3 — high leverage for immediate modernization.
                            </p>
                          </div>
                        </div>
                        <AppleButton
                          href={`/solutions/${item.serviceSlug}`}
                          variant="link-light"
                          size="sm"
                          className="shrink-0 mt-0.5"
                        >
                          Explore
                        </AppleButton>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <AppleButton
                    href={`/contact?service=${encodeURIComponent(evaluation.primaryRecommendedSlug)}`}
                    variant="primary"
                    size="md"
                  >
                    Request Tailored Roadmap
                  </AppleButton>
                  <AppleButton
                    variant="glass-light"
                    size="md"
                    onClick={handleReset}
                  >
                    <RotateCcw className="h-3.5 w-3.5 mr-1" />
                    Retake Assessment
                  </AppleButton>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
