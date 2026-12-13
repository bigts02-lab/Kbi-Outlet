import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import type { CategoryFilter, HeroSlide } from '../types/store';
import { MediaFrame } from './MediaFrame';

interface HeroSliderProps {
  slides: HeroSlide[];
  onSelectCategory: (cat: CategoryFilter) => void;
}

export const HeroSlider: React.FC<HeroSliderProps> = ({ slides, onSelectCategory }) => {
  const activeSlides = slides.filter((s) => s.active);
  const displaySlides = activeSlides.length > 0 ? activeSlides : slides;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const heroRef = useRef<HTMLElement | null>(null);
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const bgParallaxY = useTransform(scrollYProgress, [0, 1], [0, 48]);

  const safeIndex = displaySlides.length > 0 ? currentIndex % displaySlides.length : 0;
  const slide = displaySlides[safeIndex];

  useEffect(() => {
    if (displaySlides.length <= 1 || isPaused) {
      return;
    }
    const mediaReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (mediaReduced) {
      return;
    }
    const timer = window.setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % displaySlides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [displaySlides.length, isPaused]);

  if (!slide) {
    return null;
  }

  const goPrev = () => {
    setCurrentIndex((prev) => (prev - 1 + displaySlides.length) % displaySlides.length);
  };

  const goNext = () => {
    setCurrentIndex((prev) => (prev + 1) % displaySlides.length);
  };

  const handleCtaClick = (category: CategoryFilter) => {
    onSelectCategory(category);
  };

  const imageMotionProps =
    slide.animationStyle === 'cinematic-zoom'
      ? {
          initial: { opacity: 0, scale: 1.08 },
          animate: { opacity: 1, scale: 1 },
          exit: { opacity: 0, scale: 1.02 },
          transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] as const },
        }
      : slide.animationStyle === 'split-reveal'
        ? {
            initial: { opacity: 0, x: 24 },
            animate: { opacity: 1, x: 0 },
            exit: { opacity: 0, x: -24 },
            transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] as const },
          }
        : {
            initial: { opacity: 0 },
            animate: { opacity: 1 },
            exit: { opacity: 0 },
            transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] as const },
          };

  const isObsidianSplit = slide.layoutMode === 'obsidian-split';

  return (
    <section
      ref={heroRef}
      aria-label="Featured seasonal campaigns"
      className="relative overflow-hidden bg-[#0A0A0C] text-[#F8F7F4]"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="relative mx-auto min-h-[540px] max-w-[1440px] sm:min-h-[600px] lg:h-[640px]">
        {/* Animated Slide Visual Background with Scroll Parallax */}
        <AnimatePresence mode="wait">
          <motion.div
            key={slide.id}
            {...imageMotionProps}
            style={prefersReduced ? undefined : { y: bgParallaxY }}
            className="absolute inset-0 h-full w-full"
          >
            <div
              className={
                isObsidianSplit
                  ? 'ml-auto h-full w-full overflow-hidden lg:w-[46%]'
                  : 'h-full w-full'
              }
            >
              <MediaFrame
                url={slide.mediaUrl}
                type={slide.mediaType}
                alt={slide.headline}
                className={
                  isObsidianSplit
                    ? 'h-full w-full object-cover object-right'
                    : 'h-full w-full object-cover object-center'
                }
                autoPlayVideo
              />
            </div>

            {/* Measured contrast scrim so typography is crisp across all frames */}
            {isObsidianSplit ? (
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(90deg, #0A0A0C 0%, #0A0A0C 54%, rgba(10,10,12,0.88) 59%, rgba(10,10,12,0.18) 68%, rgba(10,10,12,0.04) 100%)',
                }}
              />
            ) : (
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(10,10,12,0.92) 0%, rgba(10,10,12,0.74) 44%, rgba(10,10,12,0.22) 78%, rgba(10,10,12,0.10) 100%)',
                }}
              />
            )}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#0A0A0C]/85 to-transparent" />
          </motion.div>
        </AnimatePresence>

        {/* Kinetic Written Words & Campaign CTAs */}
        <div className="relative z-10 flex h-full min-h-[540px] flex-col justify-end px-6 pt-16 pb-20 sm:min-h-[600px] sm:px-12 lg:min-h-[640px] lg:justify-center lg:pb-16">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${slide.id}-copy`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-xl"
            >
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: 0.03 }}
                className="mb-3 text-xs font-semibold tracking-[0.22em] text-[#D4B475] uppercase"
              >
                {slide.kicker}
              </motion.p>

              <motion.h1
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, delay: 0.06 }}
                className="font-display text-balance text-4xl leading-[1.04] font-semibold tracking-tight text-[#F8F7F4] sm:text-5xl lg:text-6xl"
              >
                {slide.headline}
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, delay: 0.1 }}
                className="mt-4 max-w-md text-sm leading-relaxed text-[#E7E5E4] sm:text-base"
              >
                {slide.subtitle}
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.14 }}
                className="mt-8 flex flex-wrap items-center gap-3"
              >
                {slide.ctaButtons.map((btn, idx) => (
                  <button
                    key={`${btn.label}-${idx}`}
                    type="button"
                    onClick={() => handleCtaClick(btn.category)}
                    className={
                      idx === 0
                        ? 'inline-flex min-h-[44px] items-center gap-2 bg-[#F8F7F4] px-6 py-2.5 text-sm font-semibold text-[#0A0A0C] whitespace-nowrap shrink-0 transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#D4B475] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D4B475]'
                        : 'inline-flex min-h-[44px] items-center bg-[#0A0A0C]/75 px-5 py-2.5 text-sm font-medium text-[#F8F7F4] ring-1 ring-white/30 backdrop-blur-sm whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-white hover:text-[#0A0A0C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D4B475]'
                    }
                  >
                    <span>{btn.label}</span>
                    {idx === 0 && <ArrowRight className="h-4 w-4" />}
                  </button>
                ))}
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Slide Controls Bar */}
        {displaySlides.length > 0 && (
          <div className="absolute inset-x-0 bottom-0 z-20 border-t border-white/10 bg-[#0A0A0C]/75 backdrop-blur-md">
            <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-6 py-3 sm:px-12">
              <div className="flex items-center gap-2 overflow-x-auto">
                {displaySlides.map((item, idx) => {
                  const active = idx === safeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      aria-label={`Show slide ${idx + 1}: ${item.headline}`}
                      aria-current={active ? 'true' : undefined}
                      className={`group flex items-center gap-2.5 px-3 py-1.5 text-left text-xs whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? 'text-[#F8F7F4]'
                          : 'text-[#A8A29E] hover:text-[#F8F7F4]'
                      }`}
                    >
                      <span
                        className={`tabular-nums font-semibold ${
                          active ? 'text-[#D4B475]' : 'text-[#78716C]'
                        }`}
                      >
                        0{idx + 1}
                      </span>
                      <span className="hidden max-w-[160px] truncate sm:inline font-medium">
                        {item.kicker}
                      </span>
                      {active && (
                        <span className="h-0.5 w-6 bg-[#D4B475]" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  aria-label={isPaused ? 'Resume slide animation' : 'Pause slide animation'}
                  className="inline-flex h-9 w-9 items-center justify-center border border-white/15 text-[#E7E5E4] transition-colors hover:border-[#D4B475] hover:text-[#D4B475]"
                >
                  {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous campaign slide"
                  className="inline-flex h-9 w-9 items-center justify-center border border-white/15 text-[#E7E5E4] transition-colors hover:border-[#D4B475] hover:text-[#D4B475]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next campaign slide"
                  className="inline-flex h-9 w-9 items-center justify-center border border-white/15 text-[#E7E5E4] transition-colors hover:border-[#D4B475] hover:text-[#D4B475]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
