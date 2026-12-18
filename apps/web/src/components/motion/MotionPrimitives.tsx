'use client';

import React, { useRef } from 'react';
import { MotionConfig, motion, useScroll, useTransform } from 'motion/react';

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

interface RevealProps {
  children: React.ReactNode;
  id?: string;
  delay?: number;
  y?: number;
  className?: string;
}

export function Reveal({ children, id, delay = 0, y = 40, className = '' }: RevealProps) {
  const safeDelay = Math.min(delay, 0.32);
  return (
    <motion.div
      id={id}
      initial={{ opacity: 0, y, scale: 0.97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: false, amount: 0.08, margin: '0px 0px -48px 0px' }}
      transition={{ duration: 0.58, delay: safeDelay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface CardPopUpProps {
  children: React.ReactNode;
  index?: number;
  className?: string;
}

/** Cognizant-style scroll-triggered staggered card pop-up reveal */
export function CardPopUp({ children, index = 0, className = '' }: CardPopUpProps) {
  const staggerDelay = Math.min(index * 0.1, 0.35);
  return (
    <motion.div
      initial={{ opacity: 0, y: 64, scale: 0.94 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: false, amount: 0.12, margin: '0px 0px -60px 0px' }}
      transition={{
        duration: 0.65,
        delay: staggerDelay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={`will-change-transform ${className}`}
    >
      {children}
    </motion.div>
  );
}

interface ParallaxStageProps {
  children: React.ReactNode;
  offset?: number;
  className?: string;
}

export function ParallaxStage({ children, offset = 36, className = '' }: ParallaxStageProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset]);

  return (
    <div ref={ref} className={`relative ${className}`}>
      <motion.div style={{ y }} className="will-change-transform">
        {children}
      </motion.div>
    </div>
  );
}
