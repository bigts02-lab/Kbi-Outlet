import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, Heart, ShoppingBag, X } from 'lucide-react';
import type { CurrencyCode, Product } from '../types/store';
import { calculateDiscountPercent, formatPrice } from '../utils/storeLogic';
import { MediaFrame } from './MediaFrame';
import { KBI_EASE } from './MotionPrimitives';

interface ProductQuickViewModalProps {
  product: Product | null;
  currency: CurrencyCode;
  isSaved: boolean;
  onClose: () => void;
  onToggleWishlist: (productId: string) => void;
  onAddToBag: (product: Product, size: string, quantity: number) => void;
  onOpenFullPage: (product: Product) => void;
}

export const ProductQuickViewModal: React.FC<ProductQuickViewModalProps> = ({
  product,
  currency,
  isSaved,
  onClose,
  onToggleWishlist,
  onAddToBag,
  onOpenFullPage,
}) => {
  const [selectedSize, setSelectedSize] = useState('');
  const [activeMediaIdx, setActiveMediaIdx] = useState(0);
  const [addedJustNow, setAddedJustNow] = useState(false);

  useEffect(() => {
    if (!product) return;
    setSelectedSize(product.sizes[0] ?? 'One Size');
    setActiveMediaIdx(0);
    setAddedJustNow(false);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  const activeMedia = product ? product.media[activeMediaIdx] ?? product.media[0] : undefined;
  const discountPct = product ? calculateDiscountPercent(product.price, product.originalPrice) : null;

  const handleAdd = () => {
    if (!product || !product.inStock) return;
    onAddToBag(product, selectedSize || product.sizes[0] || 'One Size', 1);
    setAddedJustNow(true);
    window.setTimeout(() => {
      onClose();
    }, 360);
  };

  return (
    <AnimatePresence>
      {product && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Quick view: ${product.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0A0A0C]/55"
          />

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.25, ease: KBI_EASE }}
            className="relative z-10 grid max-h-[90vh] w-full max-w-4xl grid-cols-1 overflow-y-auto border border-[#E5E0D8] bg-white shadow-2xl md:grid-cols-12"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close quick view"
              className="absolute top-3 right-3 z-20 inline-flex h-9 w-9 items-center justify-center bg-white/95 text-[#111113] shadow-xs transition-colors hover:bg-[#111113] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Left Visual */}
            <div className="bg-[#FAF9F6] md:col-span-6">
              <div className="relative aspect-[3/4] w-full overflow-hidden">
                {activeMedia && (
                  <MediaFrame
                    url={activeMedia.url}
                    type={activeMedia.type}
                    alt={product.title}
                    controlsVideo={activeMedia.type === 'video'}
                    autoPlayVideo={activeMedia.type === 'video'}
                    className={`h-full w-full object-cover ${
                      activeMedia.url.includes('hero_evening_editorial')
                        ? 'object-[84%_top]'
                        : activeMedia.url.includes('hero_')
                          ? 'object-[72%_top]'
                          : 'object-top'
                    }`}
                  />
                )}
              </div>

              {product.media.length > 1 && (
                <div className="flex gap-2 p-3">
                  {product.media.map((m, idx) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setActiveMediaIdx(idx)}
                      aria-label={`Preview media ${idx + 1}`}
                      className={`h-16 w-14 overflow-hidden border-2 transition-opacity ${
                        idx === activeMediaIdx ? 'border-[#111113]' : 'border-transparent opacity-65 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={m.url}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right Info */}
            <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-6">
              <div>
                <p className="text-xs font-semibold tracking-[0.18em] text-[#78716C] uppercase">
                  {product.category} · {product.subcategory}
                </p>

                <h2 className="font-display mt-2 text-3xl font-semibold text-[#111113]">
                  {product.title}
                </h2>

                <div className="mt-3 flex items-baseline gap-2.5 border-b border-[#EFECE6] pb-4">
                  <span className="tabular-nums text-xl font-semibold text-[#111113]">
                    {formatPrice(product.price, currency)}
                  </span>
                  {product.originalPrice && product.originalPrice > product.price && (
                    <span className="tabular-nums text-xs text-[#78716C] line-through">
                      {formatPrice(product.originalPrice, currency)}
                    </span>
                  )}
                  {discountPct && (
                    <span className="tabular-nums text-xs font-semibold text-[#9E2A2B]">
                      -{discountPct}%
                    </span>
                  )}
                </div>

                <p className="mt-4 text-sm leading-relaxed text-[#44403C]">
                  {product.description}
                </p>

                <div className="mt-6">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold tracking-wider text-[#111113] uppercase">
                      Size
                    </span>
                    <span className="text-[#78716C]">
                      {product.inStock ? 'In Stock' : 'Out of Stock'}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {product.sizes.map((size) => {
                      const active = selectedSize === size;
                      return (
                        <button
                          key={size}
                          type="button"
                          disabled={!product.inStock}
                          onClick={() => setSelectedSize(size)}
                          className={`min-h-[40px] min-w-[48px] border px-3 text-xs font-semibold transition-colors disabled:opacity-45 ${
                            active
                              ? 'border-[#111113] bg-[#111113] text-white'
                              : 'border-[#D6CFC3] bg-white text-[#111113] hover:border-[#111113]'
                          }`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-7 flex flex-col gap-2.5 pt-4">
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    disabled={!product.inStock}
                    onClick={handleAdd}
                    className={`inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 px-5 text-xs font-semibold tracking-wider uppercase transition-colors disabled:cursor-not-allowed disabled:bg-[#A8A29E] ${
                      addedJustNow
                        ? 'bg-[#166534] text-white'
                        : 'bg-[#111113] text-white hover:bg-[#292524]'
                    }`}
                  >
                    {addedJustNow ? (
                      <>
                        <Check className="h-4 w-4" />
                        <span>Added to Basket</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="h-4 w-4" />
                        <span>{product.inStock ? 'Add to Basket' : 'Currently Unavailable'}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleWishlist(product.id)}
                    aria-label={isSaved ? 'Remove from favourites' : 'Save to favourites'}
                    className="inline-flex min-h-[46px] items-center justify-center gap-1.5 border border-[#111113] bg-white px-4 text-xs font-semibold tracking-wider text-[#111113] uppercase transition-colors hover:bg-[#EFECE6]"
                  >
                    <Heart className={`h-4 w-4 ${isSaved ? 'fill-[#9E2A2B] text-[#9E2A2B]' : ''}`} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenFullPage(product);
                  }}
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 border border-[#D6CFC3] bg-white px-4 text-xs font-semibold tracking-wider text-[#111113] uppercase transition-colors hover:border-[#111113]"
                >
                  <span>View Full Product Details</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
