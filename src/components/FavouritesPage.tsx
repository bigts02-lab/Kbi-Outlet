import React from 'react';
import { ArrowLeft, Heart, ShoppingBag, Trash2 } from 'lucide-react';
import type { CurrencyCode, Product } from '../types/store';
import { formatPrice } from '../utils/storeLogic';
import { MediaFrame } from './MediaFrame';

interface FavouritesPageProps {
  products: Product[];
  currency: CurrencyCode;
  onNavigate: (path: string) => void;
  onRemove: (productId: string) => void;
  onAddToBag: (product: Product) => void;
}

export const FavouritesPage: React.FC<FavouritesPageProps> = ({
  products,
  currency,
  onNavigate,
  onRemove,
  onAddToBag,
}) => {
  return (
    <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E0D8] pb-5">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#78716C] uppercase">
            Saved Items
          </p>
          <h1 className="font-display mt-1 text-4xl font-semibold text-[#111113]">
            Favourites ({products.length})
          </h1>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('/shop')}
          className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#111113] uppercase hover:text-[#78716C]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Explore Collection</span>
        </button>
      </div>

      {products.length === 0 ? (
        <div className="border border-[#E5E0D8] bg-white px-6 py-20 text-center">
          <Heart className="mx-auto h-10 w-10 text-[#A8A29E]" />
          <h2 className="font-display mt-4 text-3xl font-semibold text-[#111113]">
            No Saved Styles Yet
          </h2>
          <p className="mt-2 text-sm text-[#57534E]">
            Tap the heart icon on any item to save it here while you shop.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/shop')}
            className="mt-7 inline-flex min-h-[44px] items-center bg-[#111113] px-6 text-xs font-semibold tracking-wider text-[#F8F7F4] uppercase hover:bg-[#292524]"
          >
            Start Shopping
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => {
            const cover = product.media[0];
            return (
              <article key={product.id} className="flex flex-col border border-[#E5E0D8] bg-white p-4">
                <button
                  type="button"
                  onClick={() => onNavigate(`/product/${encodeURIComponent(product.id)}`)}
                  className="relative aspect-[3/4] w-full overflow-hidden border border-[#EFECE6] bg-white"
                >
                  <MediaFrame
                    url={cover?.url ?? ''}
                    type={cover?.type ?? 'image'}
                    alt={product.title}
                    className="h-full w-full object-cover object-top"
                  />
                  {!product.inStock && (
                    <span className="absolute bottom-3 left-3 bg-[#0A0A0C]/90 px-3 py-1 text-[11px] font-semibold text-[#D4B475] uppercase">
                      Currently Unavailable
                    </span>
                  )}
                </button>

                <div className="mt-4 flex flex-1 flex-col justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#78716C]">
                      {product.category} · {product.subcategory}
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/product/${encodeURIComponent(product.id)}`)}
                      className="mt-1 text-left text-base font-semibold text-[#111113] hover:underline underline-offset-4"
                    >
                      {product.title}
                    </button>
                    <p className="tabular-nums mt-1 text-sm font-semibold text-[#111113]">
                      {formatPrice(product.price, currency)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!product.inStock}
                      onClick={() => onAddToBag(product)}
                      className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 bg-[#111113] px-4 text-xs font-semibold text-[#F8F7F4] uppercase hover:bg-[#292524] disabled:cursor-not-allowed disabled:bg-[#A8A29E]"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      <span>{product.inStock ? 'Add to Basket' : 'Currently Unavailable'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemove(product.id)}
                      aria-label={`Remove ${product.title} from favourites`}
                      className="inline-flex h-10 w-10 items-center justify-center border border-[#D6CFC3] text-[#78716C] hover:border-[#9E2A2B] hover:text-[#9E2A2B]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
