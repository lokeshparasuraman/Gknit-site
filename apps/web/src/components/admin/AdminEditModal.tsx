'use client';

import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';

const APPLE_EASE = [0.22, 1, 0.36, 1] as const;

interface AdminEditModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  maxWidthClass?: string;
  children: React.ReactNode;
}

/**
 * Centered full-screen Admin edit modal portaled to `document.body`.
 * Never gets trapped inside transformed containers, closes on backdrop click or Escape,
 * and keeps the entire edit form neatly centered on screen with zero page jump.
 */
export function AdminEditModal({
  open,
  title,
  subtitle,
  onClose,
  maxWidthClass = 'max-w-[780px]',
  children,
}: AdminEditModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="admin-edit-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={onClose}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 backdrop-blur-xs p-3 sm:p-5"
        >
          <motion.div
            key="admin-edit-modal-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.18, ease: APPLE_EASE }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full ${maxWidthClass} max-h-[90vh] flex flex-col overflow-hidden rounded-3xl border border-black/10 bg-white shadow-[0_24px_70px_rgba(0,0,0,0.3)]`}
          >
            {/* Pinned header — Close button stays visible even while scrolling */}
            <div className="shrink-0 flex items-center justify-between gap-3 border-b border-black/8 bg-white px-5 sm:px-6 py-3.5 sm:py-4">
              <div className="min-w-0">
                <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-[#1d1d1f] truncate">
                  {title}
                </h3>
                {subtitle && (
                  <p className="mt-0.5 text-[12px] text-[#6e6e73] truncate">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                aria-label="Close edit dialog"
                onClick={onClose}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#f5f5f7] text-[#1d1d1f] hover:bg-black/12 transition-colors shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4">
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
