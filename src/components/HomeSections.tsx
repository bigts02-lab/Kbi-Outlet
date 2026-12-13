import React from 'react';
import { ArrowRight, Gem, PackageCheck, Users } from 'lucide-react';
import type { CategoryFilter } from '../types/store';
import { MediaFrame } from './MediaFrame';
import { ParallaxMedia, RevealBlock } from './MotionPrimitives';

interface HomeWelcomeSectionProps {
  onSelectCategory: (cat: CategoryFilter) => void;
  onNavigate: (path: string) => void;
}

export const HomeWelcomeSection: React.FC<HomeWelcomeSectionProps> = ({
  onSelectCategory,
  onNavigate,
}) => (
  <section
    aria-label="Welcome to KBI Outlet"
    className="mx-auto max-w-[1440px] bg-white px-4 py-12 sm:px-8 lg:py-14"
  >
    <RevealBlock>
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#78716C] uppercase">
            Welcome to KBI
          </p>
          <h2 className="font-display mt-1.5 text-3xl font-semibold text-[#111113] sm:text-4xl">
            Welcome to KBI Outlet
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#44403C] sm:text-base">
            At KBI Outlet, we believe finding clothes you love should be simple. We bring together
            clothing for the whole family, with styles for different tastes, occasions and everyday
            moments.
          </p>
          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#57534E]">
            Whether you’re updating your wardrobe, shopping for your children or looking for
            something new, there’s plenty to explore.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 lg:col-span-5 lg:justify-end">
          <button
            type="button"
            onClick={() => onSelectCategory('All')}
            className="inline-flex min-h-[44px] items-center gap-2 bg-[#111113] px-6 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-[#292524]"
          >
            <span>Shop the Collection</span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/about')}
            className="inline-flex min-h-[44px] items-center border border-[#111113] bg-white px-6 text-xs font-semibold tracking-wider text-[#111113] uppercase transition-colors hover:bg-[#111113] hover:text-white"
          >
            Our Story
          </button>
        </div>
      </div>
    </RevealBlock>
  </section>
);

interface HomeBrandIntroSectionProps {
  customOrdersEnabled: boolean;
  onSelectCategory: (cat: CategoryFilter) => void;
  onNavigate: (path: string) => void;
}

export const HomeBrandIntroSection: React.FC<HomeBrandIntroSectionProps> = ({
  customOrdersEnabled,
  onSelectCategory,
  onNavigate,
}) => (
  <section
    aria-label="About KBI Outlet"
    className="mx-auto max-w-[1440px] border-t border-[#E5E0D8] bg-white px-4 py-12 sm:px-8 lg:py-16"
  >
    <RevealBlock>
      <div className="grid grid-cols-1 items-stretch gap-8 border border-[#E5E0D8] bg-white lg:grid-cols-12">
        <div className="relative min-h-[300px] overflow-hidden bg-[#EFECE6] lg:col-span-5">
          <ParallaxMedia range={18} className="h-full w-full">
            <MediaFrame
              url="/src/assets/images/kbi_family_editorial_1797160162907.jpg"
              type="image"
              alt="Fashion for the whole family at KBI Outlet"
              className="h-full w-full object-cover object-center"
            />
          </ParallaxMedia>
        </div>

        <div className="flex flex-col justify-between p-7 sm:p-10 lg:col-span-7">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.2em] text-[#78716C] uppercase">
              <Users className="h-3.5 w-3.5 text-[#D4B475]" />
              <span>About KBI Outlet</span>
            </p>
            <h2 className="font-display mt-2 text-3xl font-semibold text-[#111113] sm:text-4xl">
              Fashion for the Whole Family
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#44403C] sm:text-base">
              At KBI Outlet, we make it easier to shop for different styles in one place. Explore
              clothing for women, men, girls and boys, with options for everyday wear and special
              occasions.
            </p>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#57534E]">
              We also welcome wholesale and bulk enquiries from boutiques, resellers and businesses,
              as well as custom order requests when you need a specific style or size run.
            </p>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-[#EFECE6] pt-6">
            <button
              type="button"
              onClick={() => onSelectCategory('All')}
              className="inline-flex min-h-[44px] items-center gap-2 bg-[#111113] px-6 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-[#292524]"
            >
              <span>Explore Shop</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/wholesale')}
              className="inline-flex min-h-[44px] items-center gap-2 border border-[#111113] bg-white px-5 text-xs font-semibold tracking-wider text-[#111113] uppercase transition-colors hover:bg-[#111113] hover:text-white"
            >
              <PackageCheck className="h-3.5 w-3.5" />
              <span>Wholesale Enquiries</span>
            </button>
            {customOrdersEnabled && (
              <button
                type="button"
                onClick={() => onNavigate('/custom-request')}
                className="inline-flex min-h-[44px] items-center gap-2 border border-[#D6CFC3] bg-white px-5 text-xs font-semibold tracking-wider text-[#44403C] uppercase transition-colors hover:border-[#111113] hover:text-[#111113]"
              >
                <Gem className="h-3.5 w-3.5 text-[#D4B475]" />
                <span>Custom Orders</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </RevealBlock>
  </section>
);
