import React from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { fetchPublicBootstrap } from '@/lib/api';
import { AppleButton } from '@/components/ui/AppleButton';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Solutions',
  description:
    'Explore GKNIT technology solutions across Digital Growth, WhatsApp Automation, Cloud Voice, and CRM & Lead Management.',
  alternates: { canonical: '/solutions' },
};

export default async function SolutionsIndexPage() {
  const bootstrap = await fetchPublicBootstrap();

  return (
    <div className="bg-cognizant-hex-light text-[#1d1d1f]">
      <section className="pt-8 sm:pt-10 pb-12 sm:pb-14">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <div className="mx-auto max-w-[740px] text-center">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#0066cc]">
              Services &amp; Capabilities
            </p>
            <h1 className="mt-2.5 display-hero text-[32px] sm:text-[44px] font-semibold text-[#1d1d1f]">
              Integrated platforms built for measurable growth.
            </h1>
            <p className="mt-3 body-apple text-[16px] sm:text-[18px] text-[#6e6e73]">
              Web engineering, official WhatsApp automation, cloud voice infrastructure, and CRM systems unified under one technology partner.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {bootstrap.serviceCategories.map((cat) => (
              <div
                key={cat.id}
                className="group overflow-hidden rounded-[4px] bg-white border border-black/8 border-b-[3px] border-b-transparent hover:border-b-[#26efe9] shadow-[0_8px_24px_rgba(0,0,72,0.07)] hover:shadow-[0_16px_36px_rgba(0,0,72,0.14)] flex flex-col justify-between transition-all duration-300 hover:-translate-y-1"
              >
                {cat.heroImageUrl && (
                  <Link
                    href={`/solutions/${cat.slug}`}
                    prefetch={true}
                    className="relative aspect-[16/10] w-full overflow-hidden bg-[#000048] block shrink-0"
                  >
                    <Image
                      src={cat.heroImageUrl}
                      alt={cat.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.05]"
                    />
                  </Link>
                )}

                <div className="p-6 flex flex-col justify-between flex-1">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6e6e73]">
                      {cat.tagline}
                    </p>

                    <h2 className="mt-2 text-[21px] font-medium leading-[1.28] tracking-[-0.015em] text-[#0066cc] group-hover:text-[#1d1d1f] transition-colors">
                      <Link href={`/solutions/${cat.slug}`} prefetch={true}>
                        {cat.name}
                      </Link>
                    </h2>

                    <p className="mt-2.5 text-[13px] leading-[1.55] text-[#6e6e73] line-clamp-3">
                      {cat.description}
                    </p>

                    {cat.services.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {cat.services.slice(0, 4).map((svc) => (
                          <Link
                            key={svc.id}
                            href={`/solutions/${cat.slug}#${svc.slug}`}
                            prefetch={true}
                            className="rounded-sm bg-[#f4f6f9] border border-black/6 px-2.5 py-1 text-[11px] font-medium text-[#1d1d1f] hover:border-[#2f78c4] hover:text-[#0066cc] transition-colors"
                          >
                            {svc.name}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-6 pt-4 border-t border-black/6 flex items-center justify-between gap-3">
                    <Link
                      href={`/solutions/${cat.slug}`}
                      prefetch={true}
                      className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#1d1d1f] group-hover:text-[#0066cc]"
                    >
                      <span>Explore</span>
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                    <AppleButton
                      href={`/contact?service=${encodeURIComponent(cat.slug)}`}
                      variant="link-light"
                      size="sm"
                    >
                      Inquire
                    </AppleButton>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
