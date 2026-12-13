import React from 'react';
import type { BrandLogoVariant, BrandNameStyle } from '../types/store';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'dark' | 'light';
  logoVariant?: BrandLogoVariant;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'sm',
  variant = 'dark',
  logoVariant = 'monochrome-auto',
  className = '',
}) => {
  const heightClass =
    size === 'lg' ? 'h-24' : size === 'md' ? 'h-14' : 'h-8 sm:h-10';

  if (logoVariant === 'classic-metallic') {
    const isLight = variant === 'light';
    return (
      <span
        className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden aspect-[311/419] ${heightClass} ${
          isLight ? 'bg-transparent' : 'rounded-sm bg-[#0A0A0C]'
        } ${className}`}
        aria-hidden="true"
      >
        <img
          src="/assets/aistudio/IMG_2800_a980fb43.jpeg"
          alt="KBI OUTLET"
          referrerPolicy="no-referrer"
          className={`h-full w-full object-contain object-center ${
            isLight
              ? 'grayscale invert contrast-[1.6] brightness-[1.08] mix-blend-multiply'
              : 'contrast-110'
          }`}
        />
      </span>
    );
  }

  const effectiveBlackOnWhite =
    logoVariant === 'black-on-white' ||
    (logoVariant === 'monochrome-auto' && variant === 'light');

  if (effectiveBlackOnWhite) {
    const needsLightPlate = variant === 'dark' && logoVariant === 'black-on-white';
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center ${
          needsLightPlate ? 'rounded-[2px] bg-white p-1' : ''
        } ${className}`}
        aria-hidden="true"
      >
        <span className={`relative inline-block overflow-hidden aspect-[633/679] ${heightClass}`}>
          <img
            src="/assets/aistudio/image_16ab3a7a.png"
            alt="KBI OUTLET"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute -top-[30.63%] -left-[15.32%] h-[157.73%] w-[130.81%] max-w-none contrast-[1.15] mix-blend-multiply"
          />
        </span>
      </span>
    );
  }

  const needsDarkPlate = variant === 'light' && logoVariant === 'white-on-black';
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center ${
        needsDarkPlate ? 'rounded-[2px] bg-[#0A0A0C] p-1' : ''
      } ${className}`}
      aria-hidden="true"
    >
      <span className={`relative inline-block overflow-hidden aspect-[485/552] ${heightClass}`}>
        <img
          src="/assets/aistudio/image_1baae22c.png"
          alt="KBI OUTLET"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute -top-[20.47%] -left-[31.13%] h-[142.39%] w-[170.72%] max-w-none contrast-[1.15] mix-blend-screen"
        />
      </span>
    </span>
  );
};

interface BrandWordmarkProps {
  size?: 'header' | 'footer' | 'preview';
  variant?: 'dark' | 'light';
  nameStyle?: BrandNameStyle;
  className?: string;
}

export const BrandWordmark: React.FC<BrandWordmarkProps> = ({
  size = 'header',
  variant = 'light',
  nameStyle = 'kbi-inline',
  className = '',
}) => {
  if (nameStyle === 'editorial') {
    const textSizeClass =
      size === 'footer'
        ? 'text-2xl tracking-[0.18em]'
        : size === 'preview'
          ? 'text-lg tracking-[0.16em]'
          : 'text-sm tracking-[0.12em] sm:text-2xl sm:tracking-[0.18em]';
    const colorClass = variant === 'dark' ? 'text-[#F8F7F4]' : 'text-[#111113]';
    return (
      <span className={`font-display font-semibold whitespace-nowrap ${textSizeClass} ${colorClass} ${className}`}>
        KBI OUTLET
      </span>
    );
  }

  const heightClass =
    size === 'footer'
      ? 'h-[18px] sm:h-5'
      : size === 'preview'
        ? 'h-3.5 sm:h-4'
        : 'h-2.5 sm:h-[18px]';

  return (
    <span
      className={`relative inline-block shrink-0 overflow-hidden aspect-[788/75] ${heightClass} ${className}`}
    >
      <img
        src="/assets/aistudio/image_14be2d92.png"
        alt="KBI OUTLET"
        referrerPolicy="no-referrer"
        className={`pointer-events-none absolute -top-[666.67%] -left-[2.28%] h-[1380%] w-[105.08%] max-w-none ${
          variant === 'light'
            ? 'invert contrast-125 mix-blend-multiply'
            : 'brightness-110 contrast-125 mix-blend-screen'
        }`}
      />
    </span>
  );
};
