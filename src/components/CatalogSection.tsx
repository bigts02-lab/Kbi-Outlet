import React, { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { CategoryFilter, CurrencyCode, Product, SortOption } from '../types/store';
import {
  filterProducts,
  isProductMatchForCategory,
} from '../utils/storeLogic';
import { RevealStaggerGrid, RevealStaggerItem } from './MotionPrimitives';
import { ProductCard } from './ProductCard';

interface CatalogSectionProps {
  allActiveProducts: Product[];
  products: Product[];
  activeCategory: CategoryFilter;
  onSelectCategory: (cat: CategoryFilter) => void;
  searchQuery: string;
  onClearSearch: () => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  currency: CurrencyCode;
  customOrdersEnabled?: boolean;
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onQuickAdd: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
  onQuickView?: (product: Product) => void;
  onNavigate?: (path: string) => void;
  standalonePage?: boolean;
}

const ALL_CATEGORY_TABS: Array<{ label: string; value: CategoryFilter }> = [
  { label: 'Shop All', value: 'All' },
  { label: 'Women', value: 'Women' },
  { label: 'Men', value: 'Men' },
  { label: 'Girls', value: 'Girls' },
  { label: 'Boys', value: 'Boys' },
  { label: 'New Arrivals', value: 'New Arrivals' },
  { label: 'Best Sellers', value: 'Best Sellers' },
  { label: 'Featured Products', value: 'Featured' },
  { label: 'Sale', value: 'Offers' },
];

interface CollectionPageMeta {
  kicker: string;
  heading: string;
  paragraphs: string[];
  secondaryHeading?: string;
  secondaryCopy?: string;
}

function getCollectionMeta(category: CategoryFilter): CollectionPageMeta {
  switch (category) {
    case 'Women':
      return {
        kicker: "Women's Collection",
        heading: 'Style for Every Day',
        paragraphs: [
          'Discover women’s clothing at KBI Outlet. From relaxed everyday outfits to styles for work, weekends and special occasions, explore pieces that give you more ways to express your personal style.',
          'Whether you’re looking for something comfortable, casual or a little more dressed up, find something that suits you.',
        ],
        secondaryHeading: 'Find Your Next Favourite',
        secondaryCopy:
          'Browse the collection and discover clothing for different occasions and everyday moments.',
      };
    case 'Men':
      return {
        kicker: "Men's Collection",
        heading: 'Everyday Looks, Made Easy',
        paragraphs: [
          'Explore men’s clothing at KBI Outlet. Find styles for everyday wear, casual outings, work and special occasions.',
          'Whether you prefer simple everyday outfits or something more put together, discover clothing that fits your lifestyle.',
        ],
        secondaryHeading: 'Make Every Outfit Your Own',
        secondaryCopy: 'Explore the collection and find pieces that work with your personal style.',
      };
    case 'Girls':
      return {
        kicker: "Girls' Collection",
        heading: 'Little Looks, Big Style',
        paragraphs: [
          'Discover girls’ clothing at KBI Outlet. Explore styles for everyday activities, family outings, celebrations and special occasions.',
          'From comfortable everyday outfits to something a little different, find clothing for different moments.',
        ],
      };
    case 'Boys':
      return {
        kicker: "Boys' Collection",
        heading: 'Ready for Every Adventure',
        paragraphs: [
          'Explore boys’ clothing at KBI Outlet. Discover clothing for everyday activities, outings, family occasions and special moments.',
          'Find comfortable and practical styles for different occasions and everyday dressing.',
        ],
      };
    case 'New Arrivals':
      return {
        kicker: 'New Arrivals',
        heading: 'Something New to Discover',
        paragraphs: [
          'Take a look at the latest additions to KBI Outlet. Our New Arrivals section brings together recently added styles so you can explore what’s new and find something different for your wardrobe.',
          'Check back regularly to see the latest products.',
        ],
      };
    case 'Best Sellers':
      return {
        kicker: 'Best Sellers',
        heading: 'Customer Favourites',
        paragraphs: [
          'Discover some of the popular styles available at KBI Outlet. Explore customer favourites and find clothing that could become part of your everyday wardrobe.',
          'Take a closer look at the available products and find something you love.',
        ],
      };
    case 'Featured':
      return {
        kicker: 'Featured Collection',
        heading: 'A Closer Look at Our Favourites',
        paragraphs: [
          'Explore some of our featured pieces and discover styles you might love.',
        ],
      };
    case 'Offers':
      return {
        kicker: 'Sale',
        heading: 'Something for Less',
        paragraphs: [
          'Explore selected products available at reduced prices while stocks last.',
        ],
      };
    default:
      return {
        kicker: 'KBI Outlet Shop',
        heading: 'Explore the Collection',
        paragraphs: [
          'Welcome to the KBI Outlet shop. Discover clothing for women, men, girls and boys, all in one place.',
          'Browse our collections, explore different styles and find clothing for everyday wear, special occasions and everything in between.',
        ],
        secondaryHeading: 'Find Something You’ll Love',
        secondaryCopy:
          'Explore our available styles and take a closer look at the details of each product. Check available sizes, colours and product information before placing your order.',
      };
  }
}

export const CatalogSection: React.FC<CatalogSectionProps> = ({
  allActiveProducts,
  products,
  activeCategory,
  onSelectCategory,
  searchQuery,
  onClearSearch,
  sortBy,
  onSortChange,
  currency,
  customOrdersEnabled = true,
  wishlistIds,
  onToggleWishlist,
  onQuickAdd,
  onOpenProduct,
  onQuickView,
  onNavigate,
  standalonePage = false,
}) => {
  // Display only categories that correspond with actual active products available
  const visibleTabs = useMemo(
    () =>
      ALL_CATEGORY_TABS.filter((tab) => {
        if (tab.value === 'All') return true;
        return allActiveProducts.some((p) => isProductMatchForCategory(p, tab.value));
      }),
    [allActiveProducts],
  );

  const meta = getCollectionMeta(activeCategory);

  // If user is on a standalone category that currently has items hidden by search, keep fallback count accurate
  const totalInCategory = useMemo(
    () => filterProducts(allActiveProducts, { category: activeCategory }).length,
    [allActiveProducts, activeCategory],
  );

  return (
    <section
      id="catalog-section"
      aria-label="KBI Outlet Clothing Collection"
      className="mx-auto max-w-[1440px] bg-white px-4 py-12 sm:px-8 lg:py-14"
    >
      {standalonePage && onNavigate && (
        <div className="mb-6">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#57534E] uppercase hover:text-[#111113]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Home</span>
          </button>
        </div>
      )}

      {/* Collection Page / Section Heading */}
      <div className="mb-8 border-b border-[#E5E0D8] pb-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.2em] text-[#78716C] uppercase">
              {meta.kicker}
            </p>
            {standalonePage ? (
              <h1 className="font-display mt-1 text-3xl font-semibold text-[#111113] sm:text-5xl">
                {meta.heading}
              </h1>
            ) : (
              <h2 className="font-display mt-1 text-3xl font-semibold text-[#111113] sm:text-4xl">
                {meta.heading}
              </h2>
            )}
            <div className="mt-2.5 flex flex-col gap-1.5 text-sm leading-relaxed text-[#57534E]">
              {meta.paragraphs.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
            {standalonePage && meta.secondaryHeading && (
              <div className="mt-4 border-l-2 border-[#D4B475] pl-3.5">
                <p className="text-xs font-semibold tracking-wider text-[#111113] uppercase">
                  {meta.secondaryHeading}
                </p>
                <p className="mt-0.5 text-xs text-[#57534E]">{meta.secondaryCopy}</p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <label htmlFor="catalog-sort" className="text-xs font-medium text-[#78716C] whitespace-nowrap">
                Sort by
              </label>
              <select
                id="catalog-sort"
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value as SortOption)}
                className="border border-[#D6CFC3] bg-white px-3 py-2 text-xs font-medium text-[#111113] focus:border-[#111113] focus:outline-none"
              >
                <option value="featured">Featured</option>
                <option value="newest">Newest Arrivals</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Dynamic Shop Categories */}
        <div
          role="tablist"
          aria-label="Shop categories"
          className="mt-6 flex flex-wrap items-center gap-1.5"
        >
          {visibleTabs.map((tab) => {
            const active = activeCategory === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectCategory(tab.value)}
                className={`border px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  active
                    ? 'border-[#111113] bg-[#111113] text-white'
                    : 'border-[#E5E0D8] bg-white text-[#57534E] hover:border-[#111113] hover:text-[#111113]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {searchQuery.trim() && (
        <div className="mb-6 flex items-center justify-between border border-[#E5E0D8] bg-white px-4 py-2.5 text-sm text-[#111113]">
          <span>
            Looking for Something? Results for <strong className="font-semibold">"{searchQuery}"</strong> ({products.length}
            {totalInCategory > products.length ? ` of ${totalInCategory}` : ''})
          </span>
          <button
            type="button"
            onClick={onClearSearch}
            className="text-xs font-semibold underline underline-offset-4 hover:text-[#78716C]"
          >
            Clear search
          </button>
        </div>
      )}

      {products.length === 0 ? (
        <div className="border border-[#E5E0D8] bg-white px-6 py-16 text-center">
          <p className="font-display text-2xl font-semibold text-[#111113]">
            No products matched your search
          </p>
          <p className="mt-2 text-sm text-[#57534E]">
            Try clearing your search, switching categories or viewing all available styles.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                onSelectCategory('All');
                onClearSearch();
              }}
              className="inline-flex min-h-[44px] items-center bg-[#111113] px-6 py-2.5 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-[#292524]"
            >
              View All Products
            </button>
            {onNavigate && customOrdersEnabled && (
              <button
                type="button"
                onClick={() => onNavigate('/custom-request')}
                className="inline-flex min-h-[44px] items-center border border-[#111113] bg-white px-6 py-2.5 text-xs font-semibold tracking-wider text-[#111113] uppercase hover:bg-[#111113] hover:text-white"
              >
                Custom Orders
              </button>
            )}
          </div>
        </div>
      ) : (
        <RevealStaggerGrid className="grid grid-cols-1 gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <RevealStaggerItem key={product.id}>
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
      )}
    </section>
  );
};
