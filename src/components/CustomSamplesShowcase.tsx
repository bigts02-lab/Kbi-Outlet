import React from 'react';
import { ArrowRight, Clock, Gem } from 'lucide-react';
import type { CurrencyCode, CustomProductSample, ProductCategory } from '../types/store';
import { formatPrice } from '../utils/storeLogic';
import { MediaFrame } from './MediaFrame';

interface CustomSamplesShowcaseProps {
  samples: CustomProductSample[];
  currency: CurrencyCode;
  customOrdersEnabled: boolean;
  onRequestSimilar: (itemTitle: string, department: ProductCategory) => void;
}

export const CustomSamplesShowcase: React.FC<CustomSamplesShowcaseProps> = ({
  samples,
  currency,
  customOrdersEnabled,
  onRequestSimilar,
}) => {
  if (!customOrdersEnabled || samples.length === 0) return null;

  return (
    <section
      aria-label="KBI Outlet Custom Product Samples"
      className="mx-auto max-w-[1440px] border-t border-[#E5E0D8] bg-white px-4 py-14 sm:px-8"
    >
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-[#78716C] uppercase">
            <Gem className="h-3.5 w-3.5 text-[#D4B475]" />
            <span>KBI Outlet · Custom Orders</span>
          </div>
          <h2 className="font-display mt-1 text-3xl font-semibold text-[#111113] sm:text-4xl">
            Custom Order Examples
          </h2>
          <p className="mt-2 max-w-xl text-sm text-[#57534E]">
            See examples of custom clothing styles and size runs available on request, or send us your own sample photos and videos.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-7 md:grid-cols-3">
        {samples.map((sample) => {
          const cover = sample.media[0];
          return (
            <article
              key={sample.id}
              className="group flex flex-col border border-[#E5E0D8] bg-white transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-white">
                <MediaFrame
                  url={cover?.url ?? ''}
                  type={cover?.type ?? 'image'}
                  alt={sample.title}
                  showVideoBadge
                  className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <span className="absolute top-3 left-3 bg-[#0A0A0C]/90 px-3 py-1 text-[11px] font-semibold tracking-wider text-[#D4B475] uppercase">
                  {sample.department} Sample
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#111113]">
                    {sample.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
                    {sample.fabricNote}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#EFECE6] pt-4">
                  <div className="flex flex-col gap-0.5">
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#78716C]">
                      <Clock className="h-3 w-3" />
                      {sample.turnaround}
                    </span>
                    {sample.startingPrice && (
                      <span className="tabular-nums text-xs font-semibold text-[#111113]">
                        From {formatPrice(sample.startingPrice, currency)}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onRequestSimilar(sample.title, sample.department)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 bg-[#111113] px-4 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#292524]"
                  >
                    <span>Request Similar</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
