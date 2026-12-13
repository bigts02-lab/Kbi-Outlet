import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Film,
  Gem,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  X,
  ZoomIn,
} from 'lucide-react';
import type { CurrencyCode, Product } from '../types/store';
import { calculateDiscountPercent, formatPrice } from '../utils/storeLogic';
import { HorizontalProductSlider } from './HorizontalProductSlider';
import { MediaFrame } from './MediaFrame';
import { KBI_EASE } from './MotionPrimitives';

interface ProductDetailPageProps {
  product: Product | undefined;
  relatedProducts: Product[];
  currency: CurrencyCode;
  customOrdersEnabled?: boolean;
  isSaved: boolean;
  wishlistIds?: string[];
  onNavigate: (path: string) => void;
  onToggleWishlist: (productId: string) => void;
  onAddToBag: (product: Product, size: string, quantity: number) => void;
  onQuickAdd?: (product: Product) => void;
  onQuickView?: (product: Product) => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  product,
  relatedProducts,
  currency,
  customOrdersEnabled = true,
  isSaved,
  wishlistIds = [],
  onNavigate,
  onToggleWishlist,
  onAddToBag,
  onQuickAdd,
  onQuickView,
}) => {
  const [activeMediaIdx, setActiveMediaIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [addedBanner, setAddedBanner] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    setActiveMediaIdx(0);
    setSelectedSize(product?.sizes[0] ?? 'One Size');
    setQuantity(1);
    setAddedBanner(false);
    setLightboxOpen(false);
  }, [product?.id]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen]);

  if (!product) {
    return (
      <section className="mx-auto max-w-[1440px] px-4 py-20 text-center sm:px-8">
        <h1 className="font-display text-4xl font-semibold text-[#111113]">
          Product Currently Unavailable
        </h1>
        <p className="mt-3 text-sm text-[#57534E]">
          This product is currently unavailable. Explore our other clothing styles or contact us if
          you need help finding something similar.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/shop')}
            className="inline-flex min-h-[44px] items-center bg-[#111113] px-6 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#292524]"
          >
            Shop All Styles
          </button>
          {customOrdersEnabled && (
            <button
              type="button"
              onClick={() => onNavigate('/custom-request')}
              className="inline-flex min-h-[44px] items-center border border-[#111113] bg-white px-6 text-xs font-semibold tracking-wider text-[#111113] uppercase hover:bg-[#111113] hover:text-white"
            >
              Custom Orders
            </button>
          )}
        </div>
      </section>
    );
  }

  const activeMedia = product.media[activeMediaIdx] ?? product.media[0];
  const discountPct = calculateDiscountPercent(product.price, product.originalPrice);

  const stepMedia = (dir: -1 | 1) => {
    if (product.media.length <= 1) return;
    setActiveMediaIdx((prev) => (prev + dir + product.media.length) % product.media.length);
  };

  const handleAdd = () => {
    if (!product.inStock) return;
    onAddToBag(product, selectedSize || product.sizes[0] || 'One Size', quantity);
    setAddedBanner(true);
  };

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8 lg:py-12">
      {/* Breadcrumb Back Bar */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E0D8] pb-4">
        <button
          type="button"
          onClick={() => onNavigate(`/shop/${product.category.toLowerCase()}`)}
          className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#57534E] uppercase hover:text-[#111113]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to {product.category}</span>
        </button>
        <span className="text-xs text-[#78716C]">
          KBI Outlet / {product.category} / {product.subcategory}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left: Touch-Swipe & Zoomable Multi-Media Showcase */}
        <div className="flex flex-col gap-3 lg:col-span-7">
          <div
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null) return;
              const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
              const delta = endX - touchStartX.current;
              if (Math.abs(delta) > 40) {
                stepMedia(delta < 0 ? 1 : -1);
              }
              touchStartX.current = null;
            }}
            className="group relative aspect-[3/4] w-full overflow-hidden bg-[#EFECE6]"
          >
            <AnimatePresence mode="wait">
              {activeMedia && (
                <motion.div
                  key={activeMedia.id}
                  initial={{ opacity: 0.45 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0.45 }}
                  transition={{ duration: 0.24, ease: KBI_EASE }}
                  className="h-full w-full"
                >
                  <MediaFrame
                    url={activeMedia.url}
                    type={activeMedia.type}
                    alt={product.title}
                    controlsVideo={activeMedia.type === 'video'}
                    autoPlayVideo={activeMedia.type === 'video'}
                    className={`h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02] ${
                      activeMedia.url.includes('hero_evening_editorial')
                        ? 'object-[84%_top]'
                        : activeMedia.url.includes('hero_')
                          ? 'object-[72%_top]'
                          : 'object-top'
                    }`}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {!product.inStock && (
              <div className="pointer-events-none absolute top-4 left-4 bg-[#0A0A0C]/90 px-4 py-2 text-xs font-semibold tracking-[0.2em] text-[#D4B475] uppercase">
                Currently Unavailable
              </div>
            )}

            {activeMedia?.type === 'image' && (
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label={`Zoom image for ${product.title}`}
                className="absolute right-4 bottom-4 inline-flex h-10 w-10 items-center justify-center bg-white/95 text-[#111113] shadow-xs backdrop-blur-sm transition-colors hover:bg-[#111113] hover:text-white"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
            )}

            {product.media.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => stepMedia(-1)}
                  aria-label="Previous image"
                  className="absolute top-1/2 left-3 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center bg-white/90 text-[#111113] shadow-xs backdrop-blur-sm transition-colors hover:bg-[#111113] hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => stepMedia(1)}
                  aria-label="Next image"
                  className="absolute top-1/2 right-3 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center bg-white/90 text-[#111113] shadow-xs backdrop-blur-sm transition-colors hover:bg-[#111113] hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}
          </div>

          {product.media.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {product.media.map((m, idx) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveMediaIdx(idx)}
                  aria-label={`View media ${idx + 1} for ${product.title}`}
                  className={`relative h-24 w-20 shrink-0 overflow-hidden border-2 transition-all ${
                    idx === activeMediaIdx
                      ? 'border-[#111113]'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  {m.type === 'video' ? (
                    <div className="relative h-full w-full bg-[#111113]">
                      <video src={m.url} muted playsInline className="h-full w-full object-cover" />
                      <span className="absolute right-1 bottom-1 bg-black/80 p-1 text-white">
                        <Film className="h-3 w-3" />
                      </span>
                    </div>
                  ) : (
                    <img
                      src={m.url}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Product Details & Basket Actions */}
        <div className="flex flex-col lg:col-span-5">
          <div className="flex items-center justify-between text-xs font-medium tracking-[0.16em] text-[#78716C] uppercase">
            <span>
              {product.category} · {product.subcategory}
            </span>
            {product.tag && (
              <span className={discountPct ? 'font-semibold text-[#9E2A2B]' : 'text-[#57534E]'}>
                {product.tag}
              </span>
            )}
          </div>

          <h1 className="font-display mt-2 text-3xl font-semibold text-[#111113] sm:text-4xl">
            {product.title}
          </h1>

          <div className="mt-4 flex items-baseline gap-3 border-b border-[#EFECE6] pb-5">
            <span className="tabular-nums text-2xl font-semibold text-[#111113]">
              {formatPrice(product.price, currency)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="tabular-nums text-sm text-[#78716C] line-through">
                {formatPrice(product.originalPrice, currency)}
              </span>
            )}
            {discountPct && (
              <span className="tabular-nums text-xs font-semibold text-[#9E2A2B]">
                Save {discountPct}%
              </span>
            )}
          </div>

          <p className="mt-5 text-sm leading-relaxed text-[#44403C]">
            {product.description}
          </p>

          {/* Size Selector */}
          <div className="mt-7">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold tracking-wider text-[#111113] uppercase">
                Select Size
              </span>
              <span className="text-[#78716C]">
                {product.inStock ? 'In Stock · Ready to Dispatch' : 'Out of Stock'}
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {product.sizes.map((size) => {
                const active = selectedSize === size;
                return (
                  <motion.button
                    key={size}
                    type="button"
                    whileTap={product.inStock ? { scale: 0.95 } : undefined}
                    disabled={!product.inStock}
                    onClick={() => setSelectedSize(size)}
                    className={`min-h-[42px] min-w-[54px] border px-3 text-xs font-semibold transition-colors disabled:opacity-50 ${
                      active
                        ? 'border-[#111113] bg-[#111113] text-[#F8F7F4]'
                        : 'border-[#D6CFC3] bg-white text-[#111113] hover:border-[#111113]'
                    }`}
                  >
                    {size}
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Quantity */}
          {product.inStock && (
            <div className="mt-6 flex items-center gap-4">
              <span className="text-xs font-semibold tracking-wider text-[#111113] uppercase">
                Quantity
              </span>
              <div className="inline-flex items-center border border-[#D6CFC3] bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="inline-flex h-10 w-10 items-center justify-center text-[#111113] hover:bg-[#EFECE6]"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="tabular-nums w-10 text-center text-sm font-semibold">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Increase quantity"
                  className="inline-flex h-10 w-10 items-center justify-center text-[#111113] hover:bg-[#EFECE6]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Primary Actions */}
          <div className="mt-8 flex flex-col gap-3">
            <div className="flex flex-col gap-3 sm:flex-row">
              <motion.button
                type="button"
                whileTap={product.inStock ? { scale: 0.98 } : undefined}
                disabled={!product.inStock}
                onClick={handleAdd}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 bg-[#111113] px-6 text-xs font-semibold tracking-wider text-[#F8F7F4] uppercase transition-colors hover:bg-[#292524] disabled:cursor-not-allowed disabled:bg-[#A8A29E]"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>{product.inStock ? 'Add to Basket' : 'Currently Unavailable'}</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => onToggleWishlist(product.id)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 border border-[#111113] bg-white px-5 text-xs font-semibold tracking-wider text-[#111113] uppercase transition-colors hover:bg-[#EFECE6]"
              >
                <Heart className={`h-4 w-4 ${isSaved ? 'fill-[#9E2A2B] text-[#9E2A2B]' : ''}`} />
                <span>{isSaved ? 'Saved' : 'Save'}</span>
              </motion.button>
            </div>

            <AnimatePresence>
              {addedBanner && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  role="status"
                  className="flex flex-wrap items-center justify-between gap-2 border border-[#166534]/30 bg-[#166534]/10 px-4 py-3 text-xs font-medium text-[#166534]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Check className="h-4 w-4" />
                    Added {quantity} × {product.title} ({selectedSize}) to your basket.
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('/bag')}
                    className="font-bold underline underline-offset-4"
                  >
                    View Basket
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {customOrdersEnabled && (
              <button
                type="button"
                onClick={() =>
                  onNavigate(
                    `/custom-request?item=${encodeURIComponent(product.title)}&dept=${product.category}`,
                  )
                }
                className="inline-flex min-h-[42px] items-center justify-center gap-2 border border-[#D6CFC3] bg-white px-5 text-xs font-medium text-[#44403C] transition-colors hover:border-[#111113] hover:text-[#111113]"
              >
                <Gem className="h-3.5 w-3.5 text-[#D4B475]" />
                <span>
                  {product.inStock
                    ? 'Need a different size or custom quantity? Request a Custom Order'
                    : 'Out of Stock? Request Restock Update or Custom Order'}
                </span>
              </button>
            )}
          </div>

          <div className="mt-8 border-t border-[#EFECE6] pt-5 text-xs leading-relaxed text-[#78716C]">
            <p>
              Free UK delivery on orders over £120 · 30-day returns · Order confirmation and basket
              summary emails.
            </p>
          </div>
        </div>
      </div>

      {/* Related Products Carousel */}
      {relatedProducts.length > 0 && (
        <div className="mt-14">
          <HorizontalProductSlider
            id="related-products-slider"
            kicker={`More From ${product.category}`}
            heading={`More ${product.category} Styles`}
            products={relatedProducts}
            currency={currency}
            wishlistIds={wishlistIds}
            viewAllLabel={`View All ${product.category}`}
            onViewAll={() => onNavigate(`/shop/${product.category.toLowerCase()}`)}
            onToggleWishlist={onToggleWishlist}
            onQuickAdd={(rel) =>
              onQuickAdd ? onQuickAdd(rel) : onAddToBag(rel, rel.sizes[0] ?? 'One Size', 1)
            }
            onOpenProduct={(rel) => onNavigate(`/product/${encodeURIComponent(rel.id)}`)}
            onQuickView={onQuickView}
          />
        </div>
      )}

      {/* Image Zoom Lightbox Modal */}
      <AnimatePresence>
        {lightboxOpen && activeMedia && activeMedia.type === 'image' && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Zoomed view of ${product.title}`}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0C]/90 p-4 sm:p-8"
            onClick={() => setLightboxOpen(false)}
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close zoomed image"
              className="absolute top-4 right-4 inline-flex h-10 w-10 items-center justify-center bg-white text-[#111113] transition-colors hover:bg-[#D4B475]"
            >
              <X className="h-5 w-5" />
            </button>

            <motion.img
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.25, ease: KBI_EASE }}
              src={activeMedia.url}
              alt={product.title}
              referrerPolicy="no-referrer"
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90vh] max-w-[92vw] object-contain shadow-2xl"
            />
          </div>
        )}
      </AnimatePresence>
    </section>
  );
};
