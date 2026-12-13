import React, { useState } from 'react';
import { Film, ImageOff } from 'lucide-react';
import type { MediaKind } from '../types/store';

interface MediaFrameProps {
  url: string;
  type: MediaKind;
  alt: string;
  className?: string;
  autoPlayVideo?: boolean;
  controlsVideo?: boolean;
  showVideoBadge?: boolean;
}

export const MediaFrame: React.FC<MediaFrameProps> = ({
  url,
  type,
  alt,
  className = 'h-full w-full object-cover',
  autoPlayVideo = true,
  controlsVideo = false,
  showVideoBadge = false,
}) => {
  const [hasError, setHasError] = useState(false);

  if (!url || hasError) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#EFECE6] via-[#E5E0D8] to-[#D6CFC3] p-6 text-center text-[#57534E]">
        <ImageOff className="mb-2 h-7 w-7 opacity-60" />
        <span className="text-xs font-medium tracking-wide">{alt || 'KBI Editorial Piece'}</span>
      </div>
    );
  }

  if (type === 'video') {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#111113]">
        <video
          src={url}
          className={className}
          autoPlay={autoPlayVideo}
          muted={!controlsVideo}
          loop
          playsInline
          controls={controlsVideo}
          preload="metadata"
          aria-label={alt}
          onError={() => setHasError(true)}
        />
        {showVideoBadge && !controlsVideo && (
          <span className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1.5 bg-[#0A0A0C]/80 px-2.5 py-1 text-[11px] font-medium tracking-wider text-[#F8F7F4] uppercase backdrop-blur-sm">
            <Film className="h-3 w-3" />
            Video
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={alt}
      referrerPolicy="no-referrer"
      className={className}
      onError={() => setHasError(true)}
    />
  );
};
