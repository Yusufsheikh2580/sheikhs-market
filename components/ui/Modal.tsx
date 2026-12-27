'use client';

import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  children: React.ReactNode;
}

const sizeMap = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function Modal({ open, onClose, title, size = 'md', children }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.24, ease: [0.25, 0.1, 0.25, 1] }}
            className={cn(
              'relative z-10 w-full max-h-[90vh] overflow-y-auto rounded-lg bg-white shadow-modal border border-subtle',
              sizeMap[size]
            )}
          >
            {title && (
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-subtle bg-white/95 px-6 py-4 backdrop-blur">
                <h3 className="font-serif text-xl text-ink-primary">{title}</h3>
                <button
                  onClick={onClose}
                  aria-label="Close modal"
                  className="cursor-pointer rounded-md p-1.5 text-ink-secondary hover:bg-black/5 hover:text-ink-primary transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            )}
            {!title && (
              <button
                onClick={onClose}
                aria-label="Close modal"
                className="absolute right-4 top-4 z-20 cursor-pointer rounded-full bg-white/90 p-2 text-ink-secondary shadow-sm hover:text-ink-primary transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <div className={title ? 'p-6' : ''}>{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
