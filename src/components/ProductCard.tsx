import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Eye, Heart, Plus, ShoppingBag } from 'lucide-react';
import type { CurrencyCode, Product } from '../types/store';
import { calculateDiscountPercent, formatPrice } from '../utils/storeLogic';
import { MediaFrame } from './MediaFrame';
import { KBI_EASE } from './MotionPrimitives';

interface ProductCardProps {
  product: Product;
  currency: CurrencyCode;
  isSaved: boolean;
  onOpenProduct: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onQuickAdd: (product: Product) => void;
  onQuickView?: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  currency,
  isSaved,
  onOpenProduct,
  onToggleWishlist,
  onQuickAdd,
  onQuickView,
}) => {
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (!justAdded) return;
    const timer = window.setTimeout(() => setJustAdded(false), 1400);
    return () => window.clearTimeout(timer);
  }, [justAdded]);

  const cover = product.media[0];
  const secondary = product.media[1];
  const discountPct = calculateDiscountPercent(product.price, product.originalPrice);

  const handleAddClick = () => {
    if (!product.inStock) return;
    setJustAdded(true);
    onQuickAdd(product);
  };

  return (
    <article
      data-testid={`product-card-${product.id}`}
      className="group flex flex-col"
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden border border-[#EFECE6] bg-white">
        <button
          type="button"
          onClick={() => onOpenProduct(product)}
          aria-label={`View product ${product.title}`}
          className="block h-full w-full text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#111113]"
        >
          <MediaFrame
            url={cover?.url ?? ''}
            type={cover?.type ?? 'image'}
            alt={product.title}
            showVideoBadge
            className={`h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] ${
              cover?.url.includes('hero_evening_editorial')
                ? 'object-[84%_top]'
                : cover?.url.includes('hero_')
                  ? 'object-[72%_top]'
                  : 'object-top'
            } ${!product.inStock ? 'opacity-85 grayscale-[20%]' : ''}`}
          />
          {secondary && secondary.type === 'image' && cover?.type === 'image' && (
            <img
              src={secondary.url}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-top opacity-0 transition-opacity duration-500 ease-out group-hover:opacity-100"
            />
          )}
        </button>

        {!product.inStock && (
          <div className="pointer-events-none absolute top-3 left-3 bg-[#0A0A0C]/90 px-3 py-1.5 text-[11px] font-semibold tracking-[0.12em] text-[#D4B475] uppercase">
            Currently Unavailable
          </div>
        )}

        {/* Wishlist Heart */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.88 }}
          transition={{ duration: 0.16, ease: KBI_EASE }}
          onClick={() => onToggleWishlist(product.id)}
          aria-label={
            isSaved
              ? `Remove ${product.title} from favourites`
              : `Save ${product.title} to favourites`
          }
          aria-pressed={isSaved}
          className="absolute top-3 right-3 inline-flex h-10 w-10 items-center justify-center bg-white/95 text-[#111113] shadow-xs backdrop-blur-sm transition-colors hover:bg-[#111113] hover:text-white"
        >
          <Heart className={`h-4 w-4 ${isSaved ? 'fill-[#9E2A2B] text-[#9E2A2B]' : ''}`} />
        </motion.button>

        {/* Bottom Action Row: Quick View + Quick Add */}
        <div className="absolute right-3 bottom-3 left-3 flex items-center justify-between gap-2">
          {onQuickView ? (
            <button
              type="button"
              onClick={() => onQuickView(product)}
              aria-label={`Quick view ${product.title}`}
              className="inline-flex h-9 items-center gap-1.5 bg-white/95 px-3 text-[11px] font-semibold tracking-wider text-[#111113] uppercase shadow-xs backdrop-blur-sm transition-all duration-200 hover:bg-[#111113] hover:text-white lg:translate-y-1.5 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100 lg:focus-visible:translate-y-0 lg:focus-visible:opacity-100"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Quick View</span>
            </button>
          ) : (
            <span />
          )}

          <motion.button
            type="button"
            whileTap={product.inStock ? { scale: 0.94 } : undefined}
            onClick={handleAddClick}
            aria-label={
              product.inStock
                ? `Add ${product.title} to basket`
                : `${product.title} is currently unavailable`
            }
            disabled={!product.inStock}
            className={`inline-flex h-9 items-center gap-1.5 px-3.5 text-xs font-semibold shadow-xs backdrop-blur-sm transition-colors disabled:cursor-not-allowed disabled:bg-[#292524]/85 disabled:text-[#D4B475] ${
              justAdded
                ? 'bg-[#166534] text-white'
                : 'bg-[#0A0A0C]/90 text-white hover:bg-[#D4B475] hover:text-[#0A0A0C]'
            }`}
          >
            {!product.inStock ? (
              <span>Out of Stock</span>
            ) : justAdded ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingBag className="h-3.5 w-3.5" />
                <Plus className="h-3 w-3 -ml-1" />
              </>
            )}
          </motion.button>
        </div>
      </div>

      {/* Product Details Typography (No Pills/Boxes) */}
      <div className="mt-3.5 flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2 text-xs text-[#78716C]">
          <span className="truncate">
            {product.category} <span aria-hidden="true">·</span> {product.subcategory}
          </span>
          {!product.inStock ? (
            <span className="shrink-0 font-semibold text-[#9E2A2B]">Out of Stock</span>
          ) : (
            product.tag && (
              <span
                className={`shrink-0 font-medium ${
                  discountPct ? 'text-[#9E2A2B]' : 'text-[#57534E]'
                }`}
              >
                {product.tag}
              </span>
            )
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpenProduct(product)}
          className="text-left text-base font-semibold text-[#111113] transition-colors group-hover:text-[#292524] hover:underline underline-offset-4"
        >
          {product.title}
        </button>

        <div className="mt-0.5 flex items-baseline gap-2.5">
          <span className="tabular-nums text-[15px] font-semibold text-[#111113]">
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
      </div>
    </article>
  );
};
