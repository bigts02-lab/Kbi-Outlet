import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { CartItem, CurrencyCode } from '../types/store';
import { calculateCartTotals, formatPrice } from '../utils/storeLogic';
import { useBodyScrollLock } from '../utils/useBodyScrollLock';
import { KBI_EASE } from './MotionPrimitives';

interface BasketDrawerProps {
  open: boolean;
  items: CartItem[];
  currency: CurrencyCode;
  assignedDiscountPercent?: number;
  onClose: () => void;
  onUpdateQuantity: (productId: string, size: string, delta: number) => void;
  onRemoveItem: (productId: string, size: string) => void;
  onNavigate: (path: string) => void;
}

export const BasketDrawer: React.FC<BasketDrawerProps> = ({
  open,
  items,
  currency,
  assignedDiscountPercent = 0,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onNavigate,
}) => {
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const totals = calculateCartTotals(items, '', 'KBI30', 30, assignedDiscountPercent);
  const freeShippingThreshold = 120;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - totals.subtotal);
  const progressPct = Math.min(100, Math.round((totals.subtotal / freeShippingThreshold) * 100));

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Your Shopping Basket"
          className="fixed inset-0 z-50 flex justify-end"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0A0A0C]/50 touch-none overscroll-none"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.3, ease: KBI_EASE }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#E5E0D8] bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#E5E0D8] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-4 w-4 text-[#111113]" />
                <h2 className="font-display text-2xl font-semibold text-[#111113]">
                  Your Basket ({items.reduce((s, i) => s + i.quantity, 0)})
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close basket drawer"
                className="inline-flex h-9 w-9 items-center justify-center text-[#57534E] transition-colors hover:bg-[#EFECE6] hover:text-[#111113]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Free Delivery Progress */}
            {items.length > 0 && (
              <div className="border-b border-[#EFECE6] bg-[#FAF9F6] px-5 py-3">
                <p className="text-xs font-medium text-[#44403C]">
                  {remainingForFreeShipping === 0
                    ? 'You qualify for free UK delivery on this order.'
                    : `Add ${formatPrice(remainingForFreeShipping, currency)} more for free UK delivery.`}
                </p>
                <div className="mt-2 h-1 w-full overflow-hidden bg-[#E5E0D8]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progressPct}%` }}
                    transition={{ duration: 0.35, ease: KBI_EASE }}
                    className="h-full bg-[#111113]"
                  />
                </div>
              </div>
            )}

            {/* Items List */}
            <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                  <ShoppingBag className="h-10 w-10 text-[#A8A29E]" />
                  <p className="font-display mt-3 text-2xl font-semibold text-[#111113]">
                    Your Basket Is Empty
                  </p>
                  <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#57534E]">
                    Explore our clothing collections for women, men, girls and boys.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigate('/shop');
                    }}
                    className="mt-6 inline-flex min-h-[42px] items-center gap-2 bg-[#111113] px-6 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#292524]"
                  >
                    <span>Explore Shop</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  <div className="flex flex-col gap-4">
                    {items.map((item) => (
                      <motion.div
                        key={`${item.productId}-${item.size}`}
                        layout
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: 24 }}
                        transition={{ duration: 0.22, ease: KBI_EASE }}
                        className="flex gap-3.5 border-b border-[#EFECE6] pb-4"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onNavigate(`/product/${encodeURIComponent(item.productId)}`);
                          }}
                          className="h-24 w-20 shrink-0 overflow-hidden border border-[#EFECE6] bg-white"
                        >
                          {item.mediaType === 'video' ? (
                            <video
                              src={item.mediaUrl}
                              muted
                              playsInline
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <img
                              src={item.mediaUrl}
                              alt={item.title}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover object-top"
                            />
                          )}
                        </button>

                        <div className="flex flex-1 flex-col justify-between gap-2">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-[11px] text-[#78716C]">
                                {item.category} · Size {item.size}
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onNavigate(`/product/${encodeURIComponent(item.productId)}`);
                                }}
                                className="text-left text-sm font-semibold text-[#111113] hover:underline underline-offset-4"
                              >
                                {item.title}
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.productId, item.size)}
                              aria-label={`Remove ${item.title}`}
                              className="inline-flex h-7 w-7 items-center justify-center text-[#78716C] hover:text-[#9E2A2B]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between">
                            <div className="inline-flex items-center border border-[#D6CFC3] bg-white">
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(item.productId, item.size, -1)}
                                aria-label={`Decrease quantity for ${item.title}`}
                                className="inline-flex h-7 w-7 items-center justify-center hover:bg-[#EFECE6]"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="tabular-nums w-7 text-center text-xs font-semibold">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(item.productId, item.size, 1)}
                                aria-label={`Increase quantity for ${item.title}`}
                                className="inline-flex h-7 w-7 items-center justify-center hover:bg-[#EFECE6]"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>

                            <span className="tabular-nums text-sm font-semibold text-[#111113]">
                              {formatPrice(item.price * item.quantity, currency)}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </AnimatePresence>
              )}
            </div>

            {/* Footer Totals & Handoff */}
            {items.length > 0 && (
              <div className="border-t border-[#E5E0D8] bg-white px-5 py-4">
                <div className="flex items-baseline justify-between text-sm">
                  <span className="text-[#57534E]">Subtotal</span>
                  <span className="tabular-nums text-base font-bold text-[#111113]">
                    {formatPrice(totals.subtotal, currency)}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#78716C]">
                  Promo codes and basket reminder emails are available on the checkout page.
                </p>
                <div className="mt-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigate('/bag');
                    }}
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 bg-[#111113] px-5 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-[#292524]"
                  >
                    <span>Proceed to Basket &amp; Checkout</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex min-h-[38px] w-full items-center justify-center text-xs font-medium text-[#57534E] hover:text-[#111113]"
                  >
                    Continue Browsing
                  </button>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
