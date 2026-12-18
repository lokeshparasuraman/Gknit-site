'use client';

import React, { useState } from 'react';
import { Check, Share2 } from 'lucide-react';

export function CopyShareButton() {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard blocked in non-secure contexts
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-[12px] font-medium text-white backdrop-blur-md hover:bg-white/20 transition-colors"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Share2 className="h-3.5 w-3.5" />}
      <span>{copied ? 'Link Copied' : 'Share Article'}</span>
    </button>
  );
}
