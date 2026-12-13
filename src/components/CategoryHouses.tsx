import React from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import type { ProductCategory } from '../types/store';
import { MediaFrame } from './MediaFrame';
import {
  ParallaxMedia,
  RevealBlock,
  RevealStaggerGrid,
  RevealStaggerItem,
} from './MotionPrimitives';

interface ShowcasePairProps {
  onSelectCategory: (cat: ProductCategory) => void;
}

interface DepartmentItem {
  category: ProductCategory;
  heading: string;
  title: string;
  description: string;
  buttonLabel: string;
  imageUrl: string;
}

const ADULT_DEPARTMENTS: DepartmentItem[] = [
  {
    category: 'Women',
    heading: "Women's Collection",
    title: 'Style for Every Day',
    description:
      'Discover women’s clothing for work, weekends, casual outings and special occasions. Find pieces you can dress up, dress down and make your own.',
    buttonLabel: "Shop Women's Collection",
    imageUrl: '/src/assets/images/women_cream_knit_dress_1797160163153.jpg',
  },
  {
    category: 'Men',
    heading: "Men's Collection",
    title: 'Everyday Looks, Made Easy',
    description:
      'Explore men’s clothing for everyday wear and beyond. From casual favourites to smarter styles, find clothes that work for your lifestyle.',
    buttonLabel: "Shop Men's Collection",
    imageUrl: '/src/assets/images/men_olive_overshirt_chinos_1797160162915.jpg',
  },
];

const KIDS_DEPARTMENTS: DepartmentItem[] = [
  {
    category: 'Girls',
    heading: "Girls' Collection",
    title: 'Little Looks, Big Style',
    description:
      'Explore clothing for girls, with styles for everyday activities, family outings and special occasions.',
    buttonLabel: "Shop Girls' Collection",
    imageUrl: '/src/assets/images/girls_quilted_weekend_outfit_1797160164329.jpg',
  },
  {
    category: 'Boys',
    heading: "Boys' Collection",
    title: 'Ready for Every Adventure',
    description:
      'Discover boys’ clothing made for everyday dressing, playtime, outings and special moments.',
    buttonLabel: "Shop Boys' Collection",
    imageUrl: '/src/assets/images/boys_denim_hoodie_outfit_1797160161893.jpg',
  },
];

const ShowcasePairSection: React.FC<{
  kicker: string;
  heading: string;
  subcopy: string;
  items: DepartmentItem[];
  onSelectCategory: (cat: ProductCategory) => void;
}> = ({ kicker, heading, subcopy, items, onSelectCategory }) => (
  <section
    aria-label={heading}
    className="mx-auto max-w-[1440px] border-t border-[#E5E0D8] bg-white px-4 py-12 sm:px-8 lg:py-16"
  >
    <RevealBlock>
      <div className="mb-8 flex flex-col gap-2 border-b border-[#EFECE6] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#78716C] uppercase">
            {kicker}
          </p>
          <h2 className="font-display mt-1 text-3xl font-semibold text-[#111113] sm:text-4xl">
            {heading}
          </h2>
        </div>
        <p className="text-sm text-[#57534E]">{subcopy}</p>
      </div>
    </RevealBlock>

    <RevealStaggerGrid className="grid grid-cols-1 gap-7 md:grid-cols-2">
      {items.map((dept) => (
        <RevealStaggerItem key={dept.category}>
          <article className="group flex h-full flex-col justify-between border border-[#E5E0D8] bg-white">
            <div>
              <button
                type="button"
                onClick={() => onSelectCategory(dept.category)}
                aria-label={`Explore ${dept.heading}`}
                className="relative block aspect-[4/3] w-full overflow-hidden bg-[#FAF9F6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#111113]"
              >
                <ParallaxMedia range={16} className="h-full w-full">
                  <MediaFrame
                    url={dept.imageUrl}
                    type="image"
                    alt={dept.heading}
                    className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                </ParallaxMedia>
              </button>

              <div className="p-6 pb-3 sm:p-7 sm:pb-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold tracking-[0.18em] text-[#78716C] uppercase">
                    {dept.heading}
                  </p>
                  <ArrowUpRight className="h-4 w-4 text-[#78716C] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#111113]" />
                </div>
                <h3 className="font-display mt-1.5 text-2xl font-semibold text-[#111113] sm:text-3xl">
                  {dept.title}
                </h3>
                <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-[#57534E]">
                  {dept.description}
                </p>
              </div>
            </div>

            <div className="p-6 pt-3 sm:p-7 sm:pt-3">
              <button
                type="button"
                onClick={() => onSelectCategory(dept.category)}
                className="inline-flex min-h-[44px] items-center gap-2 border border-[#111113] bg-white px-6 text-xs font-semibold tracking-wider text-[#111113] uppercase transition-colors hover:bg-[#111113] hover:text-white"
              >
                <span>{dept.buttonLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </article>
        </RevealStaggerItem>
      ))}
    </RevealStaggerGrid>
  </section>
);

export const WomenAndMenShowcase: React.FC<ShowcasePairProps> = ({ onSelectCategory }) => (
  <ShowcasePairSection
    kicker="Women & Men"
    heading="Women’s & Men’s Collections"
    subcopy="Versatile clothing for workdays, weekends and special occasions."
    items={ADULT_DEPARTMENTS}
    onSelectCategory={onSelectCategory}
  />
);

export const GirlsAndBoysShowcase: React.FC<ShowcasePairProps> = ({ onSelectCategory }) => (
  <ShowcasePairSection
    kicker="Girls & Boys"
    heading="Girls’ & Boys’ Collections"
    subcopy="Comfortable, practical outfits ready for school days, play and family outings."
    items={KIDS_DEPARTMENTS}
    onSelectCategory={onSelectCategory}
  />
);

export const CategoryHouses: React.FC<ShowcasePairProps> = ({ onSelectCategory }) => (
  <>
    <WomenAndMenShowcase onSelectCategory={onSelectCategory} />
    <GirlsAndBoysShowcase onSelectCategory={onSelectCategory} />
  </>
);
