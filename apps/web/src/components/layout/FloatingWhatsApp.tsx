'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { MessageSquare } from 'lucide-react';

interface FloatingWhatsAppProps {
  whatsappNumber?: string | null;
}

const MotionLink = motion.create(Link);

export function FloatingWhatsApp(_props: FloatingWhatsAppProps) {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 220);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (pathname.startsWith('/admin') || pathname === '/contact') return null;

  return (
    <AnimatePresence>
      {visible && (
        <MotionLink
          href="/contact"
          prefetch={true}
          aria-label="Contact us"
          title="Contact us"
          initial={{ x: '100%', opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: '100%', opacity: 0 }}
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          className="group fixed right-0 top-1/2 -translate-y-1/2 z-40 inline-flex flex-col items-center justify-center gap-2 rounded-l-[10px] bg-[#0071e3] px-2 py-3.5 sm:px-2.5 sm:py-4 text-white shadow-[-4px_6px_20px_rgba(0,113,227,0.28)] transition-all duration-200 hover:bg-[#0077ed] hover:pr-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]"
        >
          <MessageSquare
            className="h-3.5 w-3.5 sm:h-4 sm:w-4 stroke-[2] shrink-0"
            aria-hidden="true"
          />
          <span className="[writing-mode:vertical-rl] text-[12px] sm:text-[13px] font-medium tracking-[0.02em] leading-none">
            Contact us
          </span>
        </MotionLink>
      )}
    </AnimatePresence>
  );
}
