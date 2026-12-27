'use client';

import React, { forwardRef, useId, useState } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface FloatingInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export const FloatingInput = forwardRef<HTMLInputElement, FloatingInputProps>(
  ({ label, error, className, id, value, defaultValue, onFocus, onBlur, onChange, ...props }, ref) => {
    const autoId = useId();
    const inputId = id || autoId;
    const [focused, setFocused] = useState(false);
    const [hasInternalValue, setHasInternalValue] = useState(Boolean(defaultValue));

    const isControlled = value !== undefined;
    const hasValue = isControlled ? String(value).length > 0 : hasInternalValue;
    const floated = focused || hasValue || props.type === 'date';

    return (
      <div className="w-full">
        <div className="relative">
          <input
            ref={ref}
            id={inputId}
            value={value}
            defaultValue={defaultValue}
            onFocus={(e) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur?.(e);
            }}
            onChange={(e) => {
              if (!isControlled) setHasInternalValue(e.target.value.length > 0);
              onChange?.(e);
            }}
            className={cn(
              'peer w-full rounded-md border bg-white px-4 pb-2 pt-6 text-[15px] text-ink-primary transition-colors duration-200 focus:border-accent focus:outline-none',
              error ? 'border-sale' : 'border-strong',
              className
            )}
            {...props}
          />
          <motion.label
            htmlFor={inputId}
            initial={false}
            animate={{
              y: floated ? -10 : 0,
              scale: floated ? 0.8 : 1,
              color: error ? '#DC2626' : focused ? '#2563EB' : '#6B6B6B',
            }}
            transition={{ duration: 0.18, ease: [0.25, 0.1, 0.25, 1] }}
            style={{ transformOrigin: 'left top' }}
            className="pointer-events-none absolute left-4 top-4 text-[14px] leading-none"
          >
            {label}
          </motion.label>
        </div>
        {error && <p className="mt-1.5 text-xs text-sale">{error}</p>}
      </div>
    );
  }
);

FloatingInput.displayName = 'FloatingInput';

export interface FloatingTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
}

export const FloatingTextarea = forwardRef<HTMLTextAreaElement, FloatingTextareaProps>(
  ({ label, error, className, id, value, defaultValue, onFocus, onBlur, onChange, ...props }, ref) => {
    const autoId = useId();
    const inputId = id || autoId;
    const [focused, setFocused] = useState(false);
    const [hasInternalValue, setHasInternalValue] = useState(Boolean(defaultValue));

    const isControlled = value !== undefined;
    const hasValue = isControlled ? String(value).length > 0 : hasInternalValue;
    const floated = focused || hasValue;

    return (
      <div className="w-full">
        <div className="relative">
          <textarea
            ref={ref}
            id={inputId}
            value={value}
            defaultValue={defaultValue}
            onFocus={(e) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur?.(e);
            }}
            onChange={(e) => {
              if (!isControlled) setHasInternalValue(e.target.value.length > 0);
              onChange?.(e);
            }}
            className={cn(
              'w-full rounded-md border bg-white px-4 pb-3 pt-7 text-[15px] text-ink-primary transition-colors duration-200 focus:border-accent focus:outline-none',
              error ? 'border-sale' : 'border-strong',
              className
            )}
            {...props}
          />
          <motion.label
            htmlFor={inputId}
            initial={false}
            animate={{
              y: floated ? -8 : 0,
              scale: floated ? 0.8 : 1,
              color: error ? '#DC2626' : focused ? '#2563EB' : '#6B6B6B',
            }}
            transition={{ duration: 0.18, ease: [0.25, 0.1, 0.25, 1] }}
            style={{ transformOrigin: 'left top' }}
            className="pointer-events-none absolute left-4 top-4 text-[14px] leading-none"
          >
            {label}
          </motion.label>
        </div>
        {error && <p className="mt-1.5 text-xs text-sale">{error}</p>}
      </div>
    );
  }
);

FloatingTextarea.displayName = 'FloatingTextarea';
