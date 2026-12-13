import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { CurrencyCode, Product } from '../types/store';
import { RevealBlock, RevealStaggerGrid, RevealStaggerItem } from './MotionPrimitives';
import { ProductCard } from './ProductCard';

interface HorizontalProductSliderProps {
  id?: string;
  kicker: string;
  heading: string;
  description?: string;
  products: Product[];
  currency: CurrencyCode;
  wishlistIds: string[];
  viewAllLabel?: string;
  onViewAll: () => void;
  onToggleWishlist: (productId: string) => void;
  onQuickAdd: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
  onQuickView?: (product: Product) => void;
}

export const HorizontalProductSlider: React.FC<HorizontalProductSliderProps> = ({
  id,
  kicker,
  heading,
  description,
  products,
  currency,
  wishlistIds,
  viewAllLabel = 'View All',
  onViewAll,
  onToggleWishlist,
  onQuickAdd,
  onOpenProduct,
  onQuickView,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  const updateScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanScrollPrev(el.scrollLeft > 4);
    setCanScrollNext(el.scrollLeft < maxScroll - 4);
    setScrollProgress(maxScroll > 0 ? Math.min(1, Math.max(0, el.scrollLeft / maxScroll)) : 1);
  }, []);

  useEffect(() => {
    updateScrollState();
    const el = trackRef.current;
    if (!el) return;
    const onResize = () => updateScrollState();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [products.length, updateScrollState]);

  const scrollByStep = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(280, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  if (products.length === 0) return null;

  return (
    <section
      id={id}
      aria-label={heading}
      className="mx-auto max-w-[1440px] border-t border-[#E5E0D8] bg-white px-4 py-12 sm:px-8 lg:py-16"
    >
      <RevealBlock>
        <div className="mb-8 flex flex-col gap-4 border-b border-[#EFECE6] pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-[#78716C] uppercase">
              {kicker}
            </p>
            <h2 className="font-display mt-1 text-3xl font-semibold text-[#111113] sm:text-4xl">
              {heading}
            </h2>
            {description && (
              <p className="mt-2 max-w-2xl text-sm text-[#57534E]">{description}</p>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <div className="hidden items-center gap-1.5 sm:flex">
              <button
                type="button"
                onClick={() => scrollByStep(-1)}
                disabled={!canScrollPrev}
                aria-label={`Previous items in ${heading}`}
                className="inline-flex h-10 w-10 items-center justify-center border border-[#D6CFC3] bg-white text-[#111113] transition-colors hover:border-[#111113] hover:bg-[#111113] hover:text-white disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-[#D6CFC3] disabled:hover:bg-white disabled:hover:text-[#111113]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollByStep(1)}
                disabled={!canScrollNext}
                aria-label={`Next items in ${heading}`}
                className="inline-flex h-10 w-10 items-center justify-center border border-[#D6CFC3] bg-white text-[#111113] transition-colors hover:border-[#111113] hover:bg-[#111113] hover:text-white disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-[#D6CFC3] disabled:hover:bg-white disabled:hover:text-[#111113]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={onViewAll}
              className="inline-flex min-h-[40px] items-center gap-2 border border-[#111113] bg-white px-5 text-xs font-semibold tracking-wider text-[#111113] uppercase whitespace-nowrap shrink-0 transition-colors hover:bg-[#111113] hover:text-white"
            >
              <span>{viewAllLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </RevealBlock>

      <div
        ref={trackRef}
        onScroll={updateScrollState}
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-2 sm:mx-0 sm:gap-6 sm:px-0"
      >
        <RevealStaggerGrid className="flex gap-5 sm:gap-6">
          {products.map((product) => (
            <RevealStaggerItem
              key={product.id}
              className="w-[74vw] max-w-[320px] shrink-0 snap-start sm:w-[270px] lg:w-[295px]"
            >
              <ProductCard
                product={product}
                currency={currency}
                isSaved={wishlistIds.includes(product.id)}
                onOpenProduct={onOpenProduct}
                onToggleWishlist={onToggleWishlist}
                onQuickAdd={onQuickAdd}
                onQuickView={onQuickView}
              />
            </RevealStaggerItem>
          ))}
        </RevealStaggerGrid>
      </div>

      {/* Subtle Slider Progress Line on overflow */}
      {(canScrollPrev || canScrollNext) && (
        <div className="mt-5 h-[2px] w-full overflow-hidden bg-[#EFECE6]" aria-hidden="true">
          <div
            className="h-full bg-[#111113] transition-[width] duration-200 ease-out"
            style={{ width: `${Math.max(18, Math.round(scrollProgress * 100))}%` }}
          />
        </div>
      )}
    </section>
  );
};
