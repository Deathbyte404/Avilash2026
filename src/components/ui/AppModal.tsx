import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

// Reference-counted body scroll lock & Escape key stack so nested modals
// (e.g., Preview opened over an Edit form) behave reliably in every browser.
let lockCount = 0;
let previousOverflow = '';
let previousPaddingRight = '';
const modalStack: number[] = [];
let nextModalId = 1;

function acquireBodyLock(id: number) {
  modalStack.push(id);
  if (lockCount === 0 && typeof document !== 'undefined') {
    previousOverflow = document.body.style.overflow;
    previousPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
  }
  lockCount += 1;
}

function releaseBodyLock(id: number) {
  const idx = modalStack.lastIndexOf(id);
  if (idx !== -1) modalStack.splice(idx, 1);
  lockCount = Math.max(0, lockCount - 1);
  if (lockCount === 0 && typeof document !== 'undefined') {
    document.body.style.overflow = previousOverflow;
    document.body.style.paddingRight = previousPaddingRight;
  }
}

export interface AppModalProps {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  ariaLabel?: string;
  size?: 'md' | 'lg' | 'xl';
  zIndexClass?: string;
  footer?: React.ReactNode;
  headerVariant?: 'burgundy' | 'maroon';
  bodyClassName?: string;
  closeOnBackdrop?: boolean;
  children: React.ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<AppModalProps['size']>, string> = {
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-3xl',
};

export function AppModal({
  open,
  onClose,
  title,
  subtitle,
  ariaLabel,
  size = 'lg',
  zIndexClass = 'z-[1000]',
  footer,
  headerVariant = 'burgundy',
  bodyClassName = 'px-4 sm:px-6 py-4 sm:py-5',
  closeOnBackdrop = true,
  children,
}: AppModalProps) {
  const titleId = useId();
  const modalIdRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    const id = nextModalId++;
    modalIdRef.current = id;
    acquireBodyLock(id);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && modalStack[modalStack.length - 1] === id) {
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      releaseBodyLock(id);
      modalIdRef.current = null;
    };
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  const headerBg =
    headerVariant === 'maroon'
      ? 'bg-[#3D1425] border-b border-[#C6A15B]/40'
      : 'bg-[#641E32] border-b border-[#C6A15B]/45';

  return createPortal(
    <div
      className={`app-modal-backdrop fixed inset-0 ${zIndexClass} bg-[#1E0A12]/72 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4 box-border`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={ariaLabel ? undefined : titleId}
      aria-label={ariaLabel}
      onClick={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`app-modal-panel relative w-full ${SIZE_CLASSES[size]} flex flex-col min-h-0 overflow-hidden bg-[#FCF9F2] text-[#202020] border border-[#7B1E13]/45 rounded-md shadow-2xl box-border`}
      >
        {/* Fixed Header */}
        <header
          className={`shrink-0 px-4 sm:px-6 py-3.5 sm:py-4 ${headerBg} text-[#F8F3E9] flex items-start justify-between gap-3`}
        >
          <div className="min-w-0 flex-1">
            {subtitle ? (
              <p className="text-[11px] sm:text-xs font-medium text-[#E7CD91] leading-snug mb-0.5 break-words">
                {subtitle}
              </p>
            ) : null}
            <h3
              id={titleId}
              className="text-base sm:text-lg font-serif-display font-semibold text-[#F8F3E9] leading-snug break-words"
            >
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="shrink-0 p-1.5 text-[#F8F3E9] bg-white/10 hover:bg-white/20 rounded-md transition-colors cursor-pointer"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </header>

        {/* Scrollable Body */}
        <div className={`app-modal-body flex-1 min-h-0 overflow-y-auto overflow-x-hidden ${bodyClassName}`}>
          {children}
        </div>

        {/* Fixed Footer */}
        {footer ? (
          <footer className="shrink-0 px-4 sm:px-6 py-3 sm:py-3.5 bg-[#F3EAD7] border-t border-[#7B1E13]/25">
            {footer}
          </footer>
        ) : null}
      </div>
    </div>,
    document.body
  );
}
