'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

export type AppleButtonVariant =
  | 'primary'
  | 'secondary-light'
  | 'secondary-dark'
  | 'white'
  | 'dark'
  | 'glass-dark'
  | 'glass-light'
  | 'link-light'
  | 'link-dark';

export type AppleButtonSize = 'sm' | 'md' | 'lg';

interface AppleButtonBaseProps {
  children: React.ReactNode;
  variant?: AppleButtonVariant;
  size?: AppleButtonSize;
  className?: string;
  showChevron?: boolean;
  ariaLabel?: string;
}

interface AppleLinkButtonProps extends AppleButtonBaseProps {
  href: string;
  external?: boolean;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
  type?: never;
  disabled?: never;
}

interface AppleActionButtonProps extends AppleButtonBaseProps {
  href?: undefined;
  external?: never;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
}

export type AppleButtonProps = AppleLinkButtonProps | AppleActionButtonProps;

const VARIANT_CLASSES: Record<AppleButtonVariant, string> = {
  primary:
    'bg-[#0071e3] text-white font-normal border border-transparent hover:bg-[#0077ed] active:scale-[0.985]',
  'secondary-light':
    'bg-transparent text-[#0071e3] font-normal border border-[#0071e3] hover:bg-[#0071e3] hover:text-white active:scale-[0.985]',
  'secondary-dark':
    'bg-transparent text-[#2997ff] font-normal border border-[#2997ff] hover:bg-[#0071e3] hover:border-[#0071e3] hover:text-white active:scale-[0.985]',
  white:
    'bg-white text-[#1d1d1f] font-normal border border-transparent hover:bg-[#f5f5f7] active:scale-[0.985]',
  dark:
    'bg-[#1d1d1f] text-white font-normal border border-transparent hover:bg-black active:scale-[0.985]',
  'glass-dark':
    'bg-transparent text-white font-normal border border-white/55 backdrop-blur-sm hover:bg-white hover:border-white hover:text-[#1d1d1f] active:scale-[0.985]',
  'glass-light':
    'bg-black/5 text-[#1d1d1f] font-normal border border-black/12 backdrop-blur-sm hover:bg-black/10 active:scale-[0.985]',
  'link-light':
    'bg-transparent text-[#0066cc] font-normal border-0 px-0! py-0! min-h-0! hover:underline underline-offset-4',
  'link-dark':
    'bg-transparent text-[#2997ff] font-normal border-0 px-0! py-0! min-h-0! hover:underline underline-offset-4',
};

const SIZE_CLASSES: Record<AppleButtonSize, string> = {
  sm: 'min-h-8 px-3.5 py-1.5 text-[12px]',
  md: 'min-h-[38px] px-[18px] py-2 text-[14px]',
  lg: 'min-h-11 px-[22px] py-[11px] text-[15px] sm:text-[17px]',
};

export function AppleButton(props: AppleButtonProps) {
  const {
    children,
    variant = 'primary',
    size = 'lg',
    className = '',
    showChevron,
    ariaLabel,
  } = props;

  const isInlineLink = variant === 'link-light' || variant === 'link-dark';
  const withChevron = showChevron ?? isInlineLink;

  const classes = `group inline-flex items-center justify-center gap-1.5 rounded-full leading-none tracking-[-0.016em] whitespace-nowrap transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3] focus-visible:ring-offset-2 disabled:opacity-55 disabled:pointer-events-none ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`;

  const content = (
    <>
      <span className="inline-flex items-center justify-center gap-2">{children}</span>
      {withChevron && (
        <ChevronRight
          aria-hidden="true"
          className="h-[0.95em] w-[0.95em] shrink-0 stroke-[2.2] transition-transform duration-200 group-hover:translate-x-0.5"
        />
      )}
    </>
  );

  if (props.href !== undefined) {
    const isExternalProtocol =
      props.href.startsWith('mailto:') ||
      props.href.startsWith('tel:') ||
      props.href.startsWith('http://') ||
      props.href.startsWith('https://');

    if (props.external || isExternalProtocol) {
      return (
        <a
          href={props.href}
          target={props.href.startsWith('mailto:') || props.href.startsWith('tel:') ? undefined : '_blank'}
          rel={props.href.startsWith('mailto:') || props.href.startsWith('tel:') ? undefined : 'noopener noreferrer'}
          aria-label={ariaLabel}
          onClick={props.onClick}
          className={classes}
        >
          {content}
        </a>
      );
    }

    return (
      <Link
        href={props.href}
        aria-label={ariaLabel}
        onClick={props.onClick}
        className={classes}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type={props.type ?? 'button'}
      onClick={props.onClick}
      disabled={props.disabled}
      aria-label={ariaLabel}
      className={classes}
    >
      {content}
    </button>
  );
}
