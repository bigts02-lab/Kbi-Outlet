import React from 'react';
import type {
  BrandingSettings,
  EmailBrandStyle,
  EmailLogEntry,
  EmailTemplateKind,
} from '../types/store';
import { normalizeBrandingSettings } from '../utils/storeLogic';
import { BrandLogo } from './BrandLogo';

interface BrandedEmailPreviewProps {
  style: EmailBrandStyle;
  branding?: Partial<BrandingSettings>;
  logEntry?: EmailLogEntry;
  sampleTemplate?: EmailTemplateKind;
  promoCode?: string;
  currency?: 'GBP' | 'USD' | 'EUR';
}

function getSamplePayload(
  template: EmailTemplateKind,
  promoCode: string,
  ctaLabel: string,
  currency: 'GBP' | 'USD' | 'EUR',
): Omit<EmailLogEntry, 'id' | 'deliveryStatus' | 'createdAt'> {
  const sym = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : '£';
  switch (template) {
    case 'cart_reminder':
      return {
        template,
        to: 'clara.vance@example.com',
        subject: 'KBI Outlet · Your Basket Reminder Copy',
        heading: 'Items Saved in Your KBI Outlet Basket',
        bodyText: `We saved a copy of the clothing items in your basket. Apply code ${promoCode} at checkout while outlet stock lasts.`,
        items: [
          { label: 'Belted Stone Trench Coat', meta: 'Women · Size M · Qty 1', price: `${sym}89.00` },
          { label: 'Satin Trim Blouse', meta: 'Women · Size S · Qty 1', price: `${sym}38.00` },
        ],
        ctaText: ctaLabel,
      };
    case 'registration_welcome':
      return {
        template,
        to: 'new.customer@example.com',
        subject: 'Welcome to KBI Outlet · Your Account Is Ready',
        heading: 'Welcome to KBI Outlet',
        bodyText: `Your account is active. Enjoy saved baskets, faster checkout, and code ${promoCode} on eligible items.`,
        ctaText: ctaLabel,
      };
    case 'signin_notice':
      return {
        template,
        to: 'customer@example.com',
        subject: 'KBI Outlet · Account Sign-In Notification',
        heading: 'New Sign-In to Your KBI Outlet Account',
        bodyText: 'Your account session is active and your shopping basket is synced across devices.',
        ctaText: 'View My Account',
      };
    case 'order_confirmation':
      return {
        template,
        to: 'customer@example.com',
        subject: 'KBI Outlet · Order #KBI-1043 Confirmed',
        heading: 'Thank You for Your Order #KBI-1043',
        bodyText: 'Your clothing items are being packed by our warehouse team and will be dispatched shortly.',
        items: [
          { label: 'Charcoal Smart Wool Coat', meta: 'Men · Size L · Qty 1', price: `${sym}115.00` },
        ],
        ctaText: 'Track Order Status',
      };
    case 'order_cancelled':
      return {
        template,
        to: 'customer@example.com',
        subject: 'KBI Outlet · Order #KBI-1041 Cancelled',
        heading: 'Order #KBI-1041 Has Been Cancelled',
        bodyText: 'Your order cancellation is complete and your payment hold has been released.',
        ctaText: ctaLabel,
      };
    case 'return_update':
      return {
        template,
        to: 'customer@example.com',
        subject: 'KBI Outlet · Return #RET-204 Approved',
        heading: 'Return Request #RET-204 Update',
        bodyText: 'Your 30-day return label has been approved. Please drop off your parcel within 7 days.',
        ctaText: 'View Return Details',
      };
    case 'custom_request':
      return {
        template,
        to: 'customer@example.com',
        subject: 'KBI Outlet · Custom Order Request #REQ-308',
        heading: 'Custom Order Request Logged',
        bodyText: 'Our team is reviewing your custom order request, size preference, and uploaded photos.',
        items: [
          { label: 'Double-Faced Camel Wrap Coat', meta: 'Women · Size XS', price: `${sym}125.00` },
        ],
        ctaText: 'View Request Status',
      };
    case 'contact_inquiry':
      return {
        template,
        to: 'customer@example.com',
        subject: 'KBI Outlet · Customer Support Enquiry #INQ-412',
        heading: 'We Received Your Support Enquiry',
        bodyText: 'Our customer support team has logged your order cancellation request and will reply shortly.',
        items: [
          { label: 'Belted Stone Trench Coat', meta: 'Women · Size M · Qty 1', price: `${sym}89.00` },
        ],
        ctaText: 'View Enquiry Status',
      };
    case 'admin_alert':
      return {
        template,
        to: 'owner-alerts@kbioutlet.com',
        subject: 'KBI Outlet Alert · New Order & Activity Summary',
        heading: 'Store Activity Alert: PURCHASE',
        bodyText: 'A shopper completed an outlet checkout. Open the Monitor chart for live store metrics.',
        items: [
          { label: 'Charcoal Smart Wool Coat', meta: 'Men · Size L · Qty 1', price: `${sym}115.00` },
        ],
        ctaText: 'Open Store Monitor',
      };
  }
}

export const BrandedEmailPreview: React.FC<BrandedEmailPreviewProps> = ({
  style,
  branding,
  logEntry,
  sampleTemplate = 'cart_reminder',
  promoCode = 'KBI30',
  currency = 'GBP',
}) => {
  const resolvedBranding = normalizeBrandingSettings(branding);
  const safeHeaderBg = /^#[0-9a-fA-F]{3,8}$/.test(style.headerBg) ? style.headerBg : '#0A0A0C';
  const safeAccent = /^#[0-9a-fA-F]{3,8}$/.test(style.accentColor) ? style.accentColor : '#D4B475';

  const data = logEntry ?? getSamplePayload(sampleTemplate, promoCode, style.ctaLabel, currency);

  return (
    <div className="border border-[#E5E0D8] bg-white p-4 sm:p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#78716C]">
        <span>
          <strong className="text-[#111113]">To:</strong> {data.to}
        </span>
        <span className="truncate">
          <strong className="text-[#111113]">Subject:</strong> {data.subject}
        </span>
      </div>

      <div className="mx-auto max-w-[580px] border border-[#E5E0D8] bg-white shadow-sm">
        {/* Branded Obsidian/Custom Header */}
        <div
          className="flex items-center justify-between gap-4 px-6 py-5"
          style={{
            backgroundColor: safeHeaderBg,
            borderBottom: `2px solid ${safeAccent}`,
          }}
        >
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" variant="dark" logoVariant={resolvedBranding.logoVariant} />
            <div>
              <p
                className="text-[11px] font-bold tracking-[0.22em] uppercase"
                style={{ color: safeAccent }}
              >
                KBI OUTLET
              </p>
              <p className="font-display text-lg font-semibold text-[#F8F7F4]">
                {style.greetingHeading}
              </p>
            </div>
          </div>
          <span
            className="hidden border px-2.5 py-1 text-[10px] font-semibold tracking-widest uppercase sm:inline-block"
            style={{ borderColor: safeAccent, color: safeAccent }}
          >
            Official Dispatch
          </span>
        </div>

        {/* Email Body */}
        <div className="p-6 sm:p-7">
          <h3 className="font-display text-2xl font-semibold text-[#111113]">
            {data.heading}
          </h3>
          <p className="mt-2.5 text-sm leading-relaxed text-[#44403C]">
            {data.bodyText}
          </p>

          {data.items && data.items.length > 0 && (
            <div className="mt-5 border-t border-[#EFECE6]">
              {data.items.map((item, idx) => (
                <div
                  key={`${item.label}-${idx}`}
                  className="flex items-center justify-between gap-4 border-b border-[#EFECE6] py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-[#111113]">{item.label}</p>
                    <p className="text-xs text-[#78716C]">{item.meta}</p>
                  </div>
                  {item.price && (
                    <span className="tabular-nums font-semibold text-[#111113] shrink-0">
                      {item.price}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          {data.ctaText && (
            <div className="mt-6">
              <span
                className="inline-block px-6 py-3 text-xs font-semibold tracking-[0.16em] text-[#F8F7F4] uppercase"
                style={{ backgroundColor: safeHeaderBg }}
              >
                {data.ctaText}
              </span>
            </div>
          )}

          <p className="mt-7 border-t border-[#EFECE6] pt-4 text-xs leading-relaxed text-[#78716C]">
            {style.footerSignature}
          </p>
        </div>
      </div>
    </div>
  );
};
