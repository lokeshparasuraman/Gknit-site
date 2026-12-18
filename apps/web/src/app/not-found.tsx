import React from 'react';
import Link from 'next/link';
import { GknitLogo } from '@/components/brand/GknitLogo';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white px-6 text-center">
      <GknitLogo variant="light" size="md" />
      <p className="mt-8 text-[12px] font-semibold uppercase tracking-[0.16em] text-[#0071e3]">404</p>
      <h1 className="mt-2 display-section text-[34px] sm:text-[46px] font-semibold text-[#1d1d1f]">
        The page you&apos;re looking for can&apos;t be found.
      </h1>
      <p className="mt-3 max-w-md text-[16px] text-[#6e6e73]">
        Explore our four connected technology solutions or return to the GKNIT homepage.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <Link
          href="/"
          className="rounded-full bg-[#0071e3] px-6 py-2.5 text-[14px] font-medium text-white hover:bg-[#0077ed]"
        >
          Back to Home
        </Link>
        <Link
          href="/solutions"
          className="rounded-full border border-black/15 px-6 py-2.5 text-[14px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7]"
        >
          Explore Solutions
        </Link>
      </div>
    </div>
  );
}
