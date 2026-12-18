'use client';

import React from 'react';
import Link from 'next/link';
import { GknitLogo } from '@/components/brand/GknitLogo';

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white px-6 text-center">
      <GknitLogo variant="light" size="md" />
      <h1 className="mt-8 display-section text-[32px] sm:text-[42px] font-semibold text-[#1d1d1f]">
        Something interrupted this view.
      </h1>
      <p className="mt-3 max-w-md text-[16px] text-[#6e6e73]">
        Please try reloading this page or return to the GKNIT homepage.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#0071e3] px-[22px] text-[15px] font-normal text-white hover:bg-[#0077ed] transition-colors"
        >
          Try Again
        </button>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#0071e3] px-[22px] text-[15px] font-normal text-[#0071e3] hover:bg-[#0071e3] hover:text-white transition-colors"
        >
          Go to Home
        </Link>
      </div>
    </div>
  );
}
