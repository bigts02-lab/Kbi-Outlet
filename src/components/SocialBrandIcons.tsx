import React, { useId } from 'react';
import type { SocialPlatformKey } from '../types/store';

export const InstagramBadgeIcon: React.FC = () => {
  const gradId = useId();
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#F58529" />
          <stop offset="50%" stopColor="#DD2A7B" />
          <stop offset="100%" stopColor="#8134AF" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="20" height="20" rx="5" fill={`url(#${gradId})`} />
      <circle cx="12" cy="12" r="4.2" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
      <circle cx="17.2" cy="6.8" r="1.2" fill="#FFFFFF" />
    </svg>
  );
};

export const TikTokBadgeIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="5" fill="#18181B" />
    <path
      d="M15.8 7.5c.7.9 1.7 1.4 2.8 1.5v2.2c-1.1-.1-2.1-.4-2.8-1v4.4a4.2 4.2 0 1 1-4.2-4.2c.2 0 .5 0 .7.1v2.2a2 2 0 1 0 1.4 1.9V6h2.1v1.5z"
      fill="#FFFFFF"
    />
    <path
      d="M15.2 7.1c.6.8 1.6 1.3 2.7 1.4v.5c-1.1-.1-2-.6-2.7-1.4V15a4 4 0 0 1-1.5 3.1 4.1 4.1 0 0 0 2.1-3.6V7.1h-.6z"
      fill="#25F4EE"
    />
  </svg>
);

export const FacebookBadgeIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="5" fill="#1877F2" />
    <path
      d="M14.7 19v-6.1h2l.3-2.4h-2.3V9c0-.7.2-1.2 1.2-1.2h1.2V5.7c-.2 0-1-.1-1.9-.1-1.9 0-3.2 1.1-3.2 3.2v1.7H10v2.4h2V19h2.7z"
      fill="#FFFFFF"
    />
  </svg>
);

const YouTubeBadgeIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="5" fill="#FF0000" />
    <path d="M9.8 8.3v7.4l6.3-3.7-6.3-3.7z" fill="#FFFFFF" />
  </svg>
);

const XBadgeIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="5" fill="#18181B" />
    <path
      d="M16.9 6.6h2l-4.4 5 5.1 5.8h-4l-3.1-3.6-3.6 3.6h-2l4.7-5.3L6.6 6.6h4.1l2.8 3.3 3.4-3.3zm-.7 9.7h1.1L9.9 7.6H8.7l7.5 8.7z"
      fill="#FFFFFF"
    />
  </svg>
);

const PinterestBadgeIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="5" fill="#E60023" />
    <path
      d="M12.2 6.2c-3.3 0-5.1 2.2-5.1 4.5 0 1.1.6 2.4 1.6 2.9.2.1.3 0 .3-.2l.3-1c0-.1 0-.2-.1-.3-.4-.4-.6-1-.6-1.6 0-1.6 1.2-3 3.2-3 1.7 0 2.9 1.1 2.9 2.7 0 1.8-.9 3.1-2.1 3.1-.7 0-1.2-.5-1-1.2.2-.8.6-1.6.6-2.2 0-.5-.3-.9-.8-.9-.7 0-1.2.7-1.2 1.6 0 .6.2 1 .2 1l-.8 3.4c-.2.9 0 2.1.1 2.2.1.1.1 0 .2-.1.1-.1 1-1.3 1.3-2.3l.4-1.6c.4.6 1.3 1 2.2 1 2.9 0 4.9-2.6 4.9-5.8 0-3-2.6-5.2-5.7-5.2z"
      fill="#FFFFFF"
    />
  </svg>
);

const SnapchatBadgeIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="5" fill="#FFFC00" />
    <path
      d="M12 6.3c-1.8 0-3.1 1.2-3.1 3.1v1.4c-.3.1-.7.1-.9.4-.2.2-.1.5.2.7.4.2.8.3.8.6 0 .4-.7 1.6-2.1 2.1-.3.1-.5.3-.4.6.1.3.7.5 1.4.6.2 0 .3.2.4.5.1.3.2.4.5.4.4 0 .8-.1 1.4-.1.7 0 1.1.5 1.8.5s1.1-.5 1.8-.5c.6 0 1 .1 1.4.1.3 0 .4-.1.5-.4.1-.3.2-.4.4-.5.7-.1 1.3-.3 1.4-.6.1-.3-.1-.5-.4-.6-1.4-.5-2.1-1.7-2.1-2.1 0-.3.4-.4.8-.6.3-.2.4-.5.2-.7-.2-.3-.6-.3-.9-.4V9.4c0-1.9-1.3-3.1-3.1-3.1z"
      fill="#FFFFFF"
      stroke="#111113"
      strokeWidth="1.05"
      strokeLinejoin="round"
    />
  </svg>
);

const WhatsAppBadgeIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="5" fill="#25D366" />
    <path
      d="M12 6.2a5.8 5.8 0 0 0-5 8.7l-.7 2.8 2.9-.7a5.8 5.8 0 1 0 2.8-10.8zm3.2 8c-.1.4-.8.7-1.2.8-.3.1-.7.1-1.2 0-.3-.1-.7-.2-1.2-.4-2.1-.9-3.4-3-3.5-3.1-.1-.1-.8-1.1-.8-2.1s.5-1.5.7-1.7c.2-.2.4-.2.6-.2h.4c.1 0 .3 0 .4.4.2.4.6 1.4.6 1.5.1.1.1.3 0 .4-.1.2-.2.3-.3.4-.1.1-.3.3-.4.4-.1.1-.2.3-.1.5.1.2.6 1 1.4 1.7.9.8 1.7 1.1 1.9 1.2.2.1.4.1.5-.1.1-.2.6-.7.8-.9.2-.2.3-.2.5-.1.2.1 1.3.6 1.5.7.2.1.3.2.4.3 0 .1 0 .6-.1 1z"
      fill="#FFFFFF"
    />
  </svg>
);

const ThreadsBadgeIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="5" fill="#18181B" />
    <path
      d="M15.4 11.4c-.1-.1-.2-.1-.3-.2-.2-1.6-1.1-2.6-2.8-2.6-1.1 0-2 .5-2.5 1.3l1.2.8c.4-.5.9-.8 1.4-.8.9 0 1.4.4 1.5 1.2-.5-.1-1-.1-1.5-.1-1.7 0-2.9.9-2.9 2.2 0 1.2.9 2.1 2.3 2.1 1.2 0 2.1-.6 2.4-1.5.2.3.4.7.4 1.2 0 1.3-1.1 2.2-2.8 2.2-2.1 0-3.5-1.4-3.5-3.8 0-2.5 1.5-4.1 3.7-4.1 1.6 0 2.9.8 3.4 2.1l1.4-.5c-.7-1.9-2.5-3-4.8-3-3.1 0-5.2 2.2-5.2 5.5 0 3.2 2 5.2 5 5.2 2.6 0 4.3-1.5 4.3-3.7 0-1.2-.4-2.1-1.2-2.7h.5zm-3.1 2.8c-.7 0-1.2-.3-1.2-.9 0-.6.6-1 1.5-1 .4 0 .9 0 1.3.1-.1 1.1-.7 1.8-1.6 1.8z"
      fill="#FFFFFF"
    />
  </svg>
);

const LinkedInBadgeIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="5" fill="#0A66C2" />
    <path
      d="M8.5 10.2v7.2H6.2v-7.2h2.3zm.1-2.4c0 .7-.5 1.2-1.3 1.2s-1.2-.5-1.2-1.2c0-.7.5-1.2 1.3-1.2.7 0 1.2.5 1.2 1.2zM17.8 13.3v4.1h-2.3v-3.8c0-.9-.3-1.6-1.2-1.6-.7 0-1.1.4-1.2.9-.1.2-.1.4-.1.6v3.9h-2.3s0-6.4 0-7.2h2.3v1c.3-.5.9-1.2 2.1-1.2 1.6 0 2.7 1 2.7 3.3z"
      fill="#FFFFFF"
    />
  </svg>
);

const TelegramBadgeIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="5" fill="#26A5E4" />
    <path
      d="M17.4 7.5l-2 9.4c-.1.6-.5.8-1 .5l-2.9-2.1-1.4 1.3c-.2.2-.3.3-.6.3l.2-3 5.4-4.9c.2-.2-.1-.3-.4-.1l-6.6 4.2-2.8-.9c-.6-.2-.6-.6.1-.9l11.1-4.3c.5-.2.9.1.8.6z"
      fill="#FFFFFF"
    />
  </svg>
);

const RedditBadgeIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="5" fill="#FF4500" />
    <path
      d="M17.8 12.1a1.2 1.2 0 0 0-2-.9 5.9 5.9 0 0 0-3.2-1l.5-2.6 1.8.4a.9.9 0 1 0 .2-.7l-2.2-.5a.4.4 0 0 0-.5.3l-.6 2.9a5.9 5.9 0 0 0-3.3 1 1.2 1.2 0 1 0-1.3 1.9 2.3 2.3 0 0 0-.1.7c0 2.2 2.2 4 4.9 4s4.9-1.8 4.9-4a2.3 2.3 0 0 0-.1-.7c.6-.2 1-.7 1-1.4zM10.1 13.7a.8.8 0 1 1 0-1.6.8.8 0 0 1 0 1.6zm3.8 0a.8.8 0 1 1 0-1.6.8.8 0 0 1 0 1.6zm-4 1.9c.7.5 1.4.7 2.1.7s1.4-.2 2.1-.7a.4.4 0 0 1 .5.6c-.9.7-1.7.9-2.6.9s-1.7-.2-2.6-.9a.4.4 0 0 1 .5-.6z"
      fill="#FFFFFF"
    />
  </svg>
);

const ICON_MAP: Record<SocialPlatformKey, React.FC> = {
  instagram: InstagramBadgeIcon,
  tiktok: TikTokBadgeIcon,
  facebook: FacebookBadgeIcon,
  youtube: YouTubeBadgeIcon,
  x: XBadgeIcon,
  pinterest: PinterestBadgeIcon,
  snapchat: SnapchatBadgeIcon,
  whatsapp: WhatsAppBadgeIcon,
  threads: ThreadsBadgeIcon,
  linkedin: LinkedInBadgeIcon,
  telegram: TelegramBadgeIcon,
  reddit: RedditBadgeIcon,
};

export const SocialBrandIcon: React.FC<{ platform: SocialPlatformKey }> = ({ platform }) => {
  const Icon = ICON_MAP[platform];
  return <Icon />;
};
