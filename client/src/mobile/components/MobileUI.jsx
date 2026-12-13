import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, RefreshCw, X } from 'lucide-react';

/**
 * Reusable mobile skeleton shimmer block
 */
export function MobileSkeletonCard({ lines = 3, className = '' }) {
  return (
    <div
      className={`rounded-2xl bg-white border border-[#EAE2D6] p-4 space-y-2.5 animate-pulse ${className}`}
    >
      <div className="h-3.5 w-1/3 rounded-full bg-[#EFE8DC]" />
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className={`h-3 rounded-full bg-[#F5F0E6] ${
            idx === lines - 1 ? 'w-2/3' : 'w-full'
          }`}
        />
      ))}
    </div>
  );
}

/**
 * Reusable empty state for mobile screens
 */
export function MobileEmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  actionNode,
}) {
  return (
    <div className="rounded-3xl bg-white border border-[#EAE2D6] px-5 py-8 text-center flex flex-col items-center gap-3 shadow-sm">
      {Icon && (
        <div className="w-12 h-12 rounded-2xl bg-[#FFF1E6] border border-[#FFD9B3] text-[#FF6B00] flex items-center justify-center">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <div className="space-y-1 max-w-[260px]">
        <h3 className="text-sm font-bold text-[#1B1B1B]">{title}</h3>
        {description && (
          <p className="text-xs text-[#6B7280] leading-relaxed">{description}</p>
        )}
      </div>
      {actionNode ||
        (actionLabel && onAction ? (
          <button
            type="button"
            onClick={onAction}
            className="h-10 px-5 rounded-full bg-[#FF6B00] text-white text-xs font-bold active:scale-95 transition-transform"
          >
            {actionLabel}
          </button>
        ) : null)}
    </div>
  );
}

/**
 * Reusable error state with instant retry
 */
export function MobileErrorState({ message = 'Could not load data.', onRetry }) {
  return (
    <div className="rounded-2xl bg-red-50/90 border border-red-200 p-4 flex items-center justify-between gap-3">
      <div className="flex items-start gap-2.5 min-w-0">
        <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
        <p className="text-xs font-medium text-red-700 leading-snug">{message}</p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="h-9 px-3 rounded-xl bg-white border border-red-200 text-xs font-bold text-red-700 inline-flex items-center gap-1 shrink-0 active:scale-95 transition-transform"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}

/**
 * Native-style modal bottom sheet with drag handle and safe-area inset support
 */
export function MobileBottomSheet({ isOpen, onClose, title, children }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <div
        className="absolute inset-0 bg-[#1B1B1B]/45 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative bg-[#FFFDF8] rounded-t-3xl border-t border-[#E6DFD3] shadow-2xl max-h-[86dvh] flex flex-col animate-in"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 16px)' }}
      >
        <div className="flex flex-col items-center pt-2.5 px-5 pb-3 border-b border-[#EFEAE2] bg-white rounded-t-3xl">
          <span className="w-10 h-1 rounded-full bg-[#DFD6C9] mb-2.5" />
          <div className="w-full flex items-center justify-between">
            <h3 className="font-serif text-lg font-bold text-[#1B1B1B] truncate pr-2">
              {title}
            </h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-9 h-9 rounded-full bg-[#FFFDF8] border border-[#E6DFD3] flex items-center justify-center text-[#1B1B1B] shrink-0 active:scale-95 transition-transform"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="overflow-y-auto px-4 py-4">{children}</div>
      </div>
    </div>
  );
}

/**
 * Lightweight pull-to-refresh touch container for scrollable Android pages
 */
export function MobilePullToRefresh({ onRefresh, refreshing = false, children }) {
  const startYRef = useRef(null);
  const [pullDistance, setPullDistance] = useState(0);

  const handleTouchStart = (e) => {
    if (window.scrollY <= 4 && !refreshing) {
      startYRef.current = e.touches?.[0]?.clientY ?? null;
    } else {
      startYRef.current = null;
    }
  };

  const handleTouchMove = (e) => {
    if (startYRef.current === null) return;
    const currentY = e.touches?.[0]?.clientY ?? startYRef.current;
    const diff = currentY - startYRef.current;
    if (diff > 0 && window.scrollY <= 4) {
      setPullDistance(Math.min(72, Math.round(diff * 0.45)));
    }
  };

  const handleTouchEnd = () => {
    if (pullDistance >= 52 && onRefresh && !refreshing) {
      onRefresh();
    }
    startYRef.current = null;
    setPullDistance(0);
  };

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {(pullDistance > 8 || refreshing) && (
        <div
          className="flex items-center justify-center gap-2 text-xs font-semibold text-[#9F8566] transition-all overflow-hidden"
          style={{ height: refreshing ? 36 : Math.min(36, pullDistance) }}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#FF6B00]' : ''}`} />
          <span>{refreshing ? 'Refreshing...' : pullDistance >= 52 ? 'Release to refresh' : 'Pull to refresh'}</span>
        </div>
      )}
      {children}
    </div>
  );
}
