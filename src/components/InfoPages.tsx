import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  HelpCircle,
  Mail,
  PackageCheck,
  Ruler,
  ShieldCheck,
  Truck,
  XCircle,
} from 'lucide-react';
import type {
  ContactInquiry,
  ContactTopic,
  CookieConsentPreferences,
  RegisteredUser,
} from '../types/store';
import { BotVerification } from './BotVerification';

export type InfoPageKind =
  | 'about'
  | 'wholesale'
  | 'contact'
  | 'faq'
  | 'shipping'
  | 'cancellation'
  | 'privacy-policy'
  | 'terms'
  | 'size-guide';

interface InfoPagesProps {
  page: InfoPageKind;
  currentUser: RegisteredUser | null;
  preDispatchCancellationEnabled?: boolean;
  botProtectionEnabled?: boolean;
  cookieConsent?: CookieConsentPreferences;
  onOpenCookiePreferences?: () => void;
  initialTopic?: ContactTopic;
  initialOrderNumber?: string;
  onNavigate: (path: string) => void;
  onCancelOrderByNumber?: (orderNumber: string, email: string) => Promise<void>;
  onSubmitContact: (payload: {
    topic: ContactTopic;
    orderNumber?: string;
    customerName: string;
    customerEmail: string;
    customerPhone?: string;
    businessName?: string;
    country?: string;
    businessType?: string;
    productsOfInterest?: string;
    estimatedQuantity?: string;
    message: string;
    humanToken?: string;
  }) => Promise<ContactInquiry>;
}

const CONTACT_TOPICS: ContactTopic[] = [
  'General Enquiries',
  'Product Information',
  'Order Support',
  'Delivery Questions',
  'Returns and Refunds',
  'Wholesale and Business Enquiries',
  'Order Cancellation',
  'Custom Orders',
  'Other Questions',
];

const FAQ_ITEMS: Array<{ q: string; a: string }> = [
  {
    q: 'What does KBI Outlet sell?',
    a: 'KBI Outlet offers clothing for women, men, girls and boys, covering everyday styles, seasonal pieces and clothing for special occasions.',
  },
  {
    q: 'How do I place an order?',
    a: 'Simply browse the shop, choose the product you would like, select your preferred size or option if available, and click Add to Basket. When you’re ready, go to your basket and complete checkout.',
  },
  {
    q: 'How do I know which size to choose?',
    a: 'Where sizing details or measurements are provided on the product page, please review them carefully before ordering. If you need extra guidance, feel free to contact us before placing your order.',
  },
  {
    q: 'What happens if an item is out of stock?',
    a: 'If a product or size is out of stock, it cannot be ordered at that moment. Some styles may be restocked later, so check back regularly or contact us to enquire about availability.',
  },
  {
    q: 'How long does delivery take?',
    a: 'Delivery times depend on your location and the shipping option chosen at checkout. Full delivery details are displayed during checkout and on our Shipping & Delivery page.',
  },
  {
    q: 'Can I track my order?',
    a: 'Yes. Once your order has been processed and dispatched, you will receive confirmation and any available tracking details.',
  },
  {
    q: 'Can I cancel or change my order?',
    a: 'If you need to cancel or update your order, please contact us as soon as possible after ordering. Once an order has been dispatched, it cannot be cancelled, though you may still be able to return it.',
  },
  {
    q: 'What is your returns policy?',
    a: 'If you are not completely satisfied with your order, please check our Returns & Refunds page for full instructions on returning eligible items.',
  },
  {
    q: 'How long do refunds take?',
    a: 'Once a returned item has been received and checked, approved refunds are processed back to your original payment method. Processing times vary depending on your bank or payment provider.',
  },
  {
    q: 'Do you accept wholesale or bulk enquiries?',
    a: 'Yes. Retailers, resellers and businesses interested in larger quantities can reach out through our Wholesale Enquiries page.',
  },
  {
    q: 'How can I contact KBI Outlet?',
    a: 'You can contact our team at any time through the Contact Us page.',
  },
  {
    q: 'Do you have a newsletter?',
    a: 'Yes! You can subscribe to updates on new arrivals, popular items and special offers using the newsletter sign-up form on our website.',
  },
];

export const InfoPages: React.FC<InfoPagesProps> = ({
  page,
  currentUser,
  preDispatchCancellationEnabled = true,
  botProtectionEnabled = true,
  cookieConsent,
  onOpenCookiePreferences,
  initialTopic = 'General Enquiries',
  initialOrderNumber = '',
  onNavigate,
  onCancelOrderByNumber,
  onSubmitContact,
}) => {
  const [topic, setTopic] = useState<ContactTopic>(initialTopic);
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [customerName, setCustomerName] = useState(currentUser?.name ?? '');
  const [customerEmail, setCustomerEmail] = useState(currentUser?.email ?? '');
  const [customerPhone, setCustomerPhone] = useState(currentUser?.phone ?? '');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdInquiry, setCreatedInquiry] = useState<ContactInquiry | null>(null);
  const [contactHumanToken, setContactHumanToken] = useState('');
  const [contactBotReset, setContactBotReset] = useState(0);

  // Wholesale 9-field state
  const [wsFullName, setWsFullName] = useState(currentUser?.name ?? '');
  const [wsBusinessName, setWsBusinessName] = useState('');
  const [wsEmail, setWsEmail] = useState(currentUser?.email ?? '');
  const [wsPhone, setWsPhone] = useState(currentUser?.phone ?? '');
  const [wsCountry, setWsCountry] = useState('United Kingdom');
  const [wsBusinessType, setWsBusinessType] = useState('Retail Shop');
  const [wsProducts, setWsProducts] = useState('');
  const [wsQuantity, setWsQuantity] = useState('');
  const [wsAdditional, setWsAdditional] = useState('');
  const [wsSubmitting, setWsSubmitting] = useState(false);
  const [wsError, setWsError] = useState('');
  const [wsCreated, setWsCreated] = useState<ContactInquiry | null>(null);
  const [wsHumanToken, setWsHumanToken] = useState('');
  const [wsBotReset, setWsBotReset] = useState(0);

  // Cancellation state
  const [cancelOrderNum, setCancelOrderNum] = useState(initialOrderNumber);
  const [cancelEmail, setCancelEmail] = useState(currentUser?.email ?? '');
  const [cancelStatus, setCancelStatus] = useState('');
  const [cancelErr, setCancelErr] = useState('');
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    setTopic(initialTopic);
    if (initialOrderNumber) {
      setOrderNumber(initialOrderNumber);
      setCancelOrderNum(initialOrderNumber);
    }
  }, [initialTopic, initialOrderNumber]);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (customerName.trim().length < 2 || !customerEmail.includes('@') || message.trim().length < 4) {
      setError('Please enter your full name, a valid email address, and a message.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await onSubmitContact({
        topic,
        orderNumber: orderNumber.trim().toUpperCase() || undefined,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone.trim() || undefined,
        message: message.trim(),
        humanToken: contactHumanToken || undefined,
      });
      setCreatedInquiry(created);
      setContactHumanToken('');
      setContactBotReset((n) => n + 1);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to send your message.';
      setError(msg);
      if (msg.toLowerCase().includes('bot') || msg.toLowerCase().includes('verification')) {
        setContactHumanToken('');
        setContactBotReset((n) => n + 1);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleWholesaleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setWsError('');
    if (
      wsFullName.trim().length < 2 ||
      wsBusinessName.trim().length < 2 ||
      !wsEmail.includes('@') ||
      wsProducts.trim().length < 2
    ) {
      setWsError('Please complete your name, business name, email address, and products of interest.');
      return;
    }
    setWsSubmitting(true);
    try {
      const summaryMessage = `${wsAdditional.trim() || 'Wholesale enquiry'} (Business: ${wsBusinessName.trim()}, Type: ${wsBusinessType}, Country: ${wsCountry.trim() || 'N/A'}, Products: ${wsProducts.trim()}, Est. Qty: ${wsQuantity.trim() || 'N/A'})`;
      const created = await onSubmitContact({
        topic: 'Wholesale and Business Enquiries',
        customerName: wsFullName.trim(),
        customerEmail: wsEmail.trim(),
        customerPhone: wsPhone.trim() || undefined,
        businessName: wsBusinessName.trim(),
        country: wsCountry.trim() || undefined,
        businessType: wsBusinessType,
        productsOfInterest: wsProducts.trim(),
        estimatedQuantity: wsQuantity.trim() || undefined,
        message: summaryMessage,
        humanToken: wsHumanToken || undefined,
      });
      setWsCreated(created);
      setWsHumanToken('');
      setWsBotReset((n) => n + 1);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit wholesale enquiry.';
      setWsError(msg);
      if (msg.toLowerCase().includes('bot') || msg.toLowerCase().includes('verification')) {
        setWsHumanToken('');
        setWsBotReset((n) => n + 1);
      }
    } finally {
      setWsSubmitting(false);
    }
  };

  const handleDirectCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    setCancelErr('');
    setCancelStatus('');
    if (!onCancelOrderByNumber || !cancelOrderNum.trim() || !cancelEmail.includes('@')) {
      setCancelErr('Please enter both your Order Number and the email address used at checkout.');
      return;
    }
    setCancelling(true);
    try {
      await onCancelOrderByNumber(cancelOrderNum.trim().toUpperCase(), cancelEmail.trim());
      setCancelStatus(`Order #${cancelOrderNum.trim().toUpperCase()} has been cancelled.`);
    } catch (err) {
      setCancelErr(err instanceof Error ? err.message : 'Unable to cancel this order.');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <section className="mx-auto max-w-[1040px] bg-white px-4 py-10 sm:px-8">
      <button
        type="button"
        onClick={() => onNavigate('/')}
        className="mb-6 inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#57534E] uppercase hover:text-[#111113]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to KBI Outlet</span>
      </button>

      {page === 'about' && (
        <article className="border border-[#E5E0D8] bg-white p-7 sm:p-10">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#78716C] uppercase">
            About KBI
          </p>
          <h1 className="font-display mt-2 text-4xl font-semibold text-[#111113]">
            Get to Know KBI Outlet
          </h1>

          <div className="mt-8 flex flex-col gap-7 border-t border-[#EFECE6] pt-6 text-sm leading-relaxed text-[#44403C]">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#111113]">Our Story</h2>
              <p className="mt-2">
                KBI Outlet was created to offer a clean, welcoming and convenient place to shop for clothing online. We focus on bringing together clothing for women, men, girls and boys so customers can find outfits for different occasions without having to search across dozens of places.
              </p>
              <p className="mt-2.5">
                Whether you are looking for simple everyday clothing, something smart or outfits for special family moments, KBI Outlet is designed to make discovering clothing straightforward and enjoyable.
              </p>
            </div>

            <div>
              <h2 className="font-display text-2xl font-semibold text-[#111113]">What We Offer</h2>
              <p className="mt-2">We offer clothing across several categories, including:</p>
              <ul className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <li className="border border-[#EFECE6] px-4 py-2.5 font-medium text-[#111113]">Women’s clothing</li>
                <li className="border border-[#EFECE6] px-4 py-2.5 font-medium text-[#111113]">Men’s clothing</li>
                <li className="border border-[#EFECE6] px-4 py-2.5 font-medium text-[#111113]">Girls’ clothing</li>
                <li className="border border-[#EFECE6] px-4 py-2.5 font-medium text-[#111113]">Boys’ clothing</li>
                <li className="border border-[#EFECE6] px-4 py-2.5 font-medium text-[#111113]">New arrivals and customer favourites</li>
                <li className="border border-[#EFECE6] px-4 py-2.5 font-medium text-[#111113]">Occasional and promotional pieces</li>
              </ul>
            </div>

            <div>
              <h2 className="font-display text-2xl font-semibold text-[#111113]">Our Approach</h2>
              <p className="mt-2">
                We believe shopping should feel effortless. From the way our store is organised to the service we provide after you place an order, we aim to offer clarity, reliability and helpful customer support.
              </p>
            </div>

            <div className="border-t border-[#EFECE6] pt-6">
              <h2 className="font-display text-2xl font-semibold text-[#111113]">
                Thank You for Choosing KBI
              </h2>
              <p className="mt-2">
                Whether you’re buying a single outfit or checking back to see what’s new, thank you for visiting KBI Outlet.
              </p>
              <p className="mt-3 text-sm font-semibold text-[#111113]">
                KBI Outlet – Clothing for the Whole Family.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('/shop')}
                  className="inline-flex min-h-[44px] items-center gap-2 bg-[#111113] px-6 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#292524]"
                >
                  <span>Explore the Collection</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/wholesale')}
                  className="inline-flex min-h-[44px] items-center border border-[#111113] bg-white px-6 text-xs font-semibold tracking-wider text-[#111113] uppercase hover:bg-[#111113] hover:text-white"
                >
                  Wholesale Enquiries
                </button>
              </div>
            </div>
          </div>
        </article>
      )}

      {page === 'wholesale' && (
        <div className="border border-[#E5E0D8] bg-white p-7 sm:p-10">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-[#78716C] uppercase">
            <Building2 className="h-4 w-4 text-[#D4B475]" />
            <span>Wholesale Enquiries</span>
          </div>
          <h1 className="font-display mt-2 text-4xl font-semibold text-[#111113]">
            Interested in Buying in Larger Quantities?
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#44403C]">
            KBI Outlet welcomes enquiries from businesses, retailers, resellers and trade buyers interested in purchasing clothing in bulk or wholesale quantities.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-6 border-t border-b border-[#EFECE6] py-7 md:grid-cols-2">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#111113]">Who Can Enquire?</h2>
              <p className="mt-2 text-sm text-[#57534E]">We work with:</p>
              <ul className="mt-3 flex flex-col gap-2 text-sm text-[#44403C]">
                <li>• Independent clothing stores</li>
                <li>• Online retailers and resellers</li>
                <li>• Boutique owners</li>
                <li>• Trade and bulk buyers</li>
              </ul>
            </div>

            <div>
              <h2 className="font-display text-2xl font-semibold text-[#111113]">How to Get Started</h2>
              <p className="mt-2 text-sm text-[#57534E]">
                Tell us a little about your business and what you’re looking for:
              </p>
              <ol className="mt-3 flex flex-col gap-2 text-sm text-[#44403C]">
                <li>1. Complete the wholesale enquiry form below</li>
                <li>2. Let us know which categories or styles interest you</li>
                <li>3. Share your estimated order quantity and location</li>
                <li>4. Our team will get back to you to discuss availability and next steps</li>
              </ol>
            </div>
          </div>

          <div className="mt-8">
            <h2 className="font-display text-2xl font-semibold text-[#111113]">Wholesale Enquiry Form</h2>
            {wsCreated ? (
              <div className="mt-5 border border-[#166534]/30 bg-[#166534]/10 p-6 text-sm text-[#166534]">
                <CheckCircle2 className="h-7 w-7" />
                <p className="mt-3 font-semibold text-[#111113]">
                  Reference #{wsCreated.inquiryNumber}
                </p>
                <p className="mt-1.5 text-sm text-[#44403C]">
                  Thank you for your wholesale enquiry. A member of our team will review your details and get back to you as soon as possible.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setWsCreated(null);
                    setWsAdditional('');
                  }}
                  className="mt-5 min-h-[40px] bg-[#111113] px-5 text-xs font-semibold text-white uppercase"
                >
                  Send Another Enquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleWholesaleSubmit} className="mt-5 flex flex-col gap-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="ws-fullname" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                      Full Name *
                    </label>
                    <input
                      id="ws-fullname"
                      type="text"
                      required
                      value={wsFullName}
                      onChange={(e) => setWsFullName(e.target.value)}
                      placeholder="Your full name"
                      className="mt-1.5 min-h-[44px] w-full border border-[#D6CFC3] bg-white px-3.5 text-sm focus:border-[#111113] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="ws-business" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                      Business Name *
                    </label>
                    <input
                      id="ws-business"
                      type="text"
                      required
                      value={wsBusinessName}
                      onChange={(e) => setWsBusinessName(e.target.value)}
                      placeholder="Your shop or business name"
                      className="mt-1.5 min-h-[44px] w-full border border-[#D6CFC3] bg-white px-3.5 text-sm focus:border-[#111113] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="ws-email" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                      Email Address *
                    </label>
                    <input
                      id="ws-email"
                      type="email"
                      required
                      value={wsEmail}
                      onChange={(e) => setWsEmail(e.target.value)}
                      placeholder="you@business.com"
                      className="mt-1.5 min-h-[44px] w-full border border-[#D6CFC3] bg-white px-3.5 text-sm focus:border-[#111113] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="ws-phone" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                      Phone Number
                    </label>
                    <input
                      id="ws-phone"
                      type="tel"
                      value={wsPhone}
                      onChange={(e) => setWsPhone(e.target.value)}
                      placeholder="+44 7700 900123"
                      className="mt-1.5 min-h-[44px] w-full border border-[#D6CFC3] bg-white px-3.5 text-sm focus:border-[#111113] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="ws-country" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                      Country
                    </label>
                    <input
                      id="ws-country"
                      type="text"
                      value={wsCountry}
                      onChange={(e) => setWsCountry(e.target.value)}
                      placeholder="United Kingdom"
                      className="mt-1.5 min-h-[44px] w-full border border-[#D6CFC3] bg-white px-3.5 text-sm focus:border-[#111113] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="ws-type" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                      Type of Business
                    </label>
                    <select
                      id="ws-type"
                      value={wsBusinessType}
                      onChange={(e) => setWsBusinessType(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full border border-[#D6CFC3] bg-white px-3 text-sm focus:border-[#111113] focus:outline-none"
                    >
                      <option value="Retail Shop">Retail Shop</option>
                      <option value="Online Store">Online Store</option>
                      <option value="Reseller">Reseller</option>
                      <option value="Boutique">Boutique</option>
                      <option value="Trade Buyer">Trade &amp; Bulk Buyer</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="ws-products" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                      Products of Interest *
                    </label>
                    <input
                      id="ws-products"
                      type="text"
                      required
                      value={wsProducts}
                      onChange={(e) => setWsProducts(e.target.value)}
                      placeholder="e.g. Women's coats, Boys' knitwear"
                      className="mt-1.5 min-h-[44px] w-full border border-[#D6CFC3] bg-white px-3.5 text-sm focus:border-[#111113] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="ws-qty" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                      Estimated Quantity
                    </label>
                    <input
                      id="ws-qty"
                      type="text"
                      value={wsQuantity}
                      onChange={(e) => setWsQuantity(e.target.value)}
                      placeholder="e.g. 50–100 units"
                      className="mt-1.5 min-h-[44px] w-full border border-[#D6CFC3] bg-white px-3.5 text-sm focus:border-[#111113] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="ws-notes" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Additional Information
                  </label>
                  <textarea
                    id="ws-notes"
                    rows={4}
                    value={wsAdditional}
                    onChange={(e) => setWsAdditional(e.target.value)}
                    placeholder="Share delivery destination, preferred sizes, or anything else we should know..."
                    className="mt-1.5 w-full border border-[#D6CFC3] bg-white p-3.5 text-sm focus:border-[#111113] focus:outline-none"
                  />
                </div>

                <BotVerification
                  enabled={botProtectionEnabled}
                  value={wsHumanToken}
                  onVerify={setWsHumanToken}
                  resetSignal={wsBotReset}
                  idPrefix="wholesale-bot"
                />

                {wsError && <p role="alert" className="text-xs font-medium text-[#9E2A2B]">{wsError}</p>}

                <button
                  type="submit"
                  disabled={wsSubmitting}
                  className="min-h-[46px] bg-[#111113] px-7 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#292524] disabled:opacity-50"
                >
                  {wsSubmitting ? 'Sending Wholesale Enquiry...' : 'Send Wholesale Enquiry'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {page === 'contact' && (
        <div className="border border-[#E5E0D8] bg-white p-7 sm:p-10">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-[#78716C] uppercase">
            <Mail className="h-4 w-4 text-[#D4B475]" />
            <span>Contact Us</span>
          </div>
          <h1 className="font-display mt-2 text-4xl font-semibold text-[#111113]">
            We’re Here to Help.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#57534E]">
            If you have a question about an order, need information about a product or would like to enquire about wholesale purchasing, our team is ready to help.
          </p>

          {createdInquiry ? (
            <div className="mt-8 border border-[#166534]/30 bg-[#166534]/10 p-6 text-sm text-[#166534]">
              <CheckCircle2 className="h-7 w-7" />
              <h2 className="font-display mt-3 text-2xl font-semibold text-[#111113]">
                Message #{createdInquiry.inquiryNumber} Sent
              </h2>
              <p className="mt-2 text-xs text-[#44403C]">
                Thank you for getting in touch. We have sent a confirmation email to <strong>{createdInquiry.customerEmail}</strong> and a member of our team will reply soon.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCreatedInquiry(null);
                  setMessage('');
                }}
                className="mt-5 min-h-[40px] bg-[#111113] px-5 text-xs font-semibold text-white uppercase"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleContactSubmit} className="mt-7 flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-topic" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Enquiry Category
                  </label>
                  <select
                    id="contact-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value as ContactTopic)}
                    className="mt-1.5 min-h-[44px] w-full border border-[#D6CFC3] bg-white px-3 text-sm focus:border-[#111113] focus:outline-none"
                  >
                    {CONTACT_TOPICS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="contact-order" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Order Number (Optional)
                  </label>
                  <input
                    id="contact-order"
                    type="text"
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value)}
                    placeholder="KBI-1042"
                    className="mt-1.5 min-h-[44px] w-full border border-[#D6CFC3] bg-white px-3.5 text-sm uppercase focus:border-[#111113] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your full name"
                    className="mt-1.5 min-h-[44px] w-full border border-[#D6CFC3] bg-white px-3.5 text-sm focus:border-[#111113] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 min-h-[44px] w-full border border-[#D6CFC3] bg-white px-3.5 text-sm focus:border-[#111113] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="contact-phone" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Phone (Optional)
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+44 7700 900123"
                    className="mt-1.5 min-h-[44px] w-full border border-[#D6CFC3] bg-white px-3.5 text-sm focus:border-[#111113] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-msg" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                  Message
                </label>
                <textarea
                  id="contact-msg"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your question or request here and our team will be glad to help..."
                  className="mt-1.5 w-full border border-[#D6CFC3] bg-white p-3.5 text-sm focus:border-[#111113] focus:outline-none"
                />
              </div>

              <BotVerification
                enabled={botProtectionEnabled}
                value={contactHumanToken}
                onVerify={setContactHumanToken}
                resetSignal={contactBotReset}
                idPrefix="contact-bot"
              />

              {error && <p role="alert" className="text-xs font-medium text-[#9E2A2B]">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[46px] bg-[#111113] px-7 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#292524] disabled:opacity-50"
              >
                {submitting ? 'Sending Message...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      )}

      {page === 'faq' && (
        <article className="border border-[#E5E0D8] bg-white p-7 sm:p-10">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-[#78716C] uppercase">
            <HelpCircle className="h-4 w-4 text-[#D4B475]" />
            <span>Help &amp; Information</span>
          </div>
          <h1 className="font-display mt-2 text-4xl font-semibold text-[#111113]">
            Frequently Asked Questions
          </h1>
          <p className="mt-2 text-sm text-[#57534E]">
            Answers to common questions about shopping at KBI Outlet, sizing, delivery, returns, and wholesale enquiries.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-4 border-t border-[#EFECE6] pt-6 md:grid-cols-2">
            {FAQ_ITEMS.map((item, idx) => (
              <div key={idx} className="border border-[#E5E0D8] bg-white p-5">
                <h2 className="font-display text-xl font-semibold text-[#111113]">
                  {item.q}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#44403C]">{item.a}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#EFECE6] pt-6">
            <p className="text-sm text-[#57534E]">Still have a question? We’re always happy to help.</p>
            <button
              type="button"
              onClick={() => onNavigate('/contact')}
              className="inline-flex min-h-[42px] items-center gap-2 bg-[#111113] px-5 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#292524]"
            >
              <span>Contact Us</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </article>
      )}

      {page === 'shipping' && (
        <article className="border border-[#E5E0D8] bg-white p-7 sm:p-10">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-[#78716C] uppercase">
            <Truck className="h-4 w-4 text-[#D4B475]" />
            <span>Customer Service</span>
          </div>
          <h1 className="font-display mt-2 text-4xl font-semibold text-[#111113]">
            Shipping &amp; Delivery
          </h1>

          <div className="mt-8 flex flex-col gap-6 border-t border-[#EFECE6] pt-6 text-sm leading-relaxed text-[#44403C]">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#111113]">Order Processing</h2>
              <p className="mt-1.5">
                Once your order is placed, our team prepares it for dispatch. Orders are processed in the order they are received.
              </p>
            </div>
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#111113]">Delivery Times</h2>
              <p className="mt-1.5">
                Estimated delivery times and shipping fees are shown at checkout based on your delivery address. Free UK delivery applies on orders over £120.
              </p>
            </div>
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#111113]">Tracking Your Order</h2>
              <p className="mt-1.5">
                When your order is dispatched, we send an email with confirmation and tracking information where available.
              </p>
            </div>
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#111113]">Delivery Questions</h2>
              <p className="mt-1.5">
                If your order hasn’t arrived when expected or you need help with delivery details, please contact us and quote your order number.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/contact?topic=Delivery+Questions')}
                className="mt-4 inline-flex min-h-[42px] items-center gap-2 bg-[#111113] px-5 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#292524]"
              >
                <span>Ask a Delivery Question</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </article>
      )}

      {page === 'cancellation' && (
        <article className="border border-[#E5E0D8] bg-white p-7 sm:p-10">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-[#78716C] uppercase">
            <XCircle className="h-4 w-4 text-[#9E2A2B]" />
            <span>Order Cancellation</span>
          </div>
          <h1 className="font-display mt-2 text-4xl font-semibold text-[#111113]">
            Need to Cancel an Order?
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#44403C]">
            If you need to cancel an order, please contact us as quickly as possible after placing it.
          </p>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#57534E]">
            We can only cancel orders that have not yet been dispatched. If your order has already been shipped, you can return it once it arrives.
          </p>

          <div className="mt-8 border-t border-[#EFECE6] pt-6">
            {preDispatchCancellationEnabled && onCancelOrderByNumber ? (
              <form onSubmit={handleDirectCancel} className="flex max-w-md flex-col gap-3.5">
                <h2 className="font-display text-2xl font-semibold text-[#111113]">
                  Cancel Before Dispatch
                </h2>
                <div>
                  <label htmlFor="cnl-num" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Order Number
                  </label>
                  <input
                    id="cnl-num"
                    type="text"
                    required
                    value={cancelOrderNum}
                    onChange={(e) => setCancelOrderNum(e.target.value)}
                    placeholder="KBI-1042"
                    className="mt-1 min-h-[42px] w-full border border-[#D6CFC3] bg-white px-3 text-sm uppercase focus:border-[#111113] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="cnl-email" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Email Used at Checkout
                  </label>
                  <input
                    id="cnl-email"
                    type="email"
                    required
                    value={cancelEmail}
                    onChange={(e) => setCancelEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1 min-h-[42px] w-full border border-[#D6CFC3] bg-white px-3 text-sm focus:border-[#111113] focus:outline-none"
                  />
                </div>
                {cancelErr && <p role="alert" className="text-xs font-medium text-[#9E2A2B]">{cancelErr}</p>}
                {cancelStatus && (
                  <p role="status" className="border border-[#166534]/30 bg-[#166534]/10 p-3 text-xs font-medium text-[#166534]">
                    {cancelStatus}
                  </p>
                )}
                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={cancelling}
                    className="min-h-[44px] bg-[#9E2A2B] px-6 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#7F1D1D] disabled:opacity-50"
                  >
                    {cancelling ? 'Cancelling...' : 'Cancel Order'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('/returns')}
                    className="min-h-[44px] border border-[#111113] bg-white px-5 text-xs font-semibold tracking-wider text-[#111113] uppercase hover:bg-[#111113] hover:text-white"
                  >
                    Returns &amp; Refunds
                  </button>
                </div>
              </form>
            ) : (
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#111113]">
                  Contact Us to Cancel an Order
                </h2>
                <p className="mt-2 text-sm text-[#57534E]">
                  Please message our support team with your order number so we can check whether your order can still be stopped before dispatch.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('/contact?topic=Order+Cancellation')}
                    className="inline-flex min-h-[44px] items-center gap-2 bg-[#111113] px-6 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#292524]"
                  >
                    <span>Contact Us to Cancel</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('/returns')}
                    className="inline-flex min-h-[44px] items-center border border-[#111113] bg-white px-5 text-xs font-semibold tracking-wider text-[#111113] uppercase hover:bg-[#111113] hover:text-white"
                  >
                    Go to Returns &amp; Refunds
                  </button>
                </div>
              </div>
            )}
          </div>
        </article>
      )}

      {page === 'privacy-policy' && (
        <article className="border border-[#E5E0D8] bg-white p-7 sm:p-10">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-[#78716C] uppercase">
            <ShieldCheck className="h-4 w-4 text-[#D4B475]" />
            <span>Privacy Policy</span>
          </div>
          <h1 className="font-display mt-2 text-4xl font-semibold text-[#111113]">
            Your Privacy Matters to Us
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#44403C]">
            At KBI Outlet, we respect your privacy and take care of the personal information you share with us.
          </p>

          <div className="mt-7 border-t border-[#EFECE6] pt-6 text-sm leading-relaxed text-[#44403C]">
            <p className="font-semibold text-[#111113]">
              Information you provide when shopping, creating an account or contacting us is used to:
            </p>
            <ul className="mt-3 flex flex-col gap-2">
              <li>• Process and deliver your orders</li>
              <li>• Send order updates and basket reminders when requested</li>
              <li>• Respond to customer service and wholesale enquiries</li>
              <li>• Handle returns, cancellations and refunds</li>
              <li>• Share updates if you choose to join our newsletter</li>
              <li>• Keep your shopping experience smooth and secure</li>
              <li>• We never sell your personal information to third parties</li>
            </ul>
            <div className="mt-6 border border-[#E5E0D8] bg-[#FAF8F5] p-5">
              <h2 className="font-display text-2xl font-semibold text-[#111113]">
                Cookies &amp; Your Preferences
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
                KBI Outlet uses essential browser cookies for account sign-in, basket security, and human verification. Preference and analytics cookies are optional and only set if you accept them.
              </p>
              {cookieConsent && (
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-[#44403C]">
                  <span>
                    Essential Cookies: <strong className="text-[#166534]">Always Active</strong>
                  </span>
                  <span>
                    Preference Cookies:{' '}
                    <strong>{cookieConsent.preferences ? 'Enabled' : 'Declined'}</strong>
                  </span>
                  <span>
                    Analytics Cookies:{' '}
                    <strong>{cookieConsent.analytics ? 'Enabled' : 'Declined'}</strong>
                  </span>
                </div>
              )}
              {onOpenCookiePreferences && (
                <button
                  type="button"
                  onClick={onOpenCookiePreferences}
                  className="mt-4 inline-flex min-h-[40px] items-center border border-[#111113] bg-white px-4 text-xs font-semibold tracking-wider text-[#111113] uppercase transition-colors hover:bg-[#111113] hover:text-white"
                >
                  Manage or Decline Cookies
                </button>
              )}
            </div>

            <p className="mt-6">
              If you have any questions about your information or would like to update your preferences, please{' '}
              <button
                type="button"
                onClick={() => onNavigate('/contact')}
                className="font-semibold text-[#111113] underline underline-offset-4"
              >
                contact us
              </button>
              .
            </p>
          </div>
        </article>
      )}

      {page === 'terms' && (
        <article className="border border-[#E5E0D8] bg-white p-7 sm:p-10">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#78716C] uppercase">
            KBI Outlet
          </p>
          <h1 className="font-display mt-2 text-4xl font-semibold text-[#111113]">
            Terms &amp; Conditions
          </h1>
          <div className="mt-8 flex flex-col gap-6 border-t border-[#EFECE6] pt-6 text-sm leading-relaxed text-[#44403C]">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#111113]">1. Using Our Website</h2>
              <p className="mt-1.5">
                By accessing and shopping on the KBI Outlet website, you agree to these terms.
              </p>
            </div>
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#111113]">2. Products &amp; Availability</h2>
              <p className="mt-1.5">
                All products are subject to availability. We try to keep product details, pricing and images as accurate as possible, though availability can change.
              </p>
            </div>
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#111113]">3. Prices &amp; Payments</h2>
              <p className="mt-1.5">
                Prices are displayed on the website before checkout. Payment must be completed before an order is confirmed and prepared for dispatch.
              </p>
            </div>
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#111113]">4. Orders</h2>
              <p className="mt-1.5">
                Once an order is placed, you will receive an order confirmation. We reserve the right to cancel or refund an order if an item is unavailable or if there is an error with an order.
              </p>
            </div>
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#111113]">5. Delivery &amp; Returns</h2>
              <p className="mt-1.5">
                Delivery, cancellation and return requests are handled in line with our store policies.
              </p>
            </div>
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#111113]">6. Changes to Terms</h2>
              <p className="mt-1.5">
                We may update these terms from time to time.
              </p>
            </div>
          </div>
        </article>
      )}

      {page === 'size-guide' && (
        <article className="border border-[#E5E0D8] bg-white p-7 sm:p-10">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-[#78716C] uppercase">
            <Ruler className="h-4 w-4 text-[#D4B475]" />
            <span>KBI Outlet · Sizing Help</span>
          </div>
          <h1 className="font-display mt-2 text-4xl font-semibold text-[#111113]">
            Size Guide
          </h1>
          <p className="mt-2 text-sm text-[#57534E]">
            Standard garment measurements in centimetres across Women, Men, Girls and Boys. If you need extra guidance before ordering, feel free to contact us.
          </p>

          <div className="mt-8 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#111113] text-[#111113] uppercase tracking-wider">
                  <th className="py-3 pr-4">Collection</th>
                  <th className="py-3 px-4">Size</th>
                  <th className="py-3 px-4">Chest / Bust (cm)</th>
                  <th className="py-3 px-4">Waist (cm)</th>
                  <th className="py-3 pl-4">Fit Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE6] text-[#44403C]">
                <tr><td className="py-3 pr-4 font-semibold">Women</td><td className="py-3 px-4">XS / S / M / L</td><td className="py-3 px-4">82–100</td><td className="py-3 px-4">64–82</td><td className="py-3 pl-4">Comfortable everyday fit</td></tr>
                <tr><td className="py-3 pr-4 font-semibold">Men</td><td className="py-3 px-4">S / M / L / XL</td><td className="py-3 px-4">94–114</td><td className="py-3 px-4">78–98</td><td className="py-3 pl-4">Regular modern fit</td></tr>
                <tr><td className="py-3 pr-4 font-semibold">Girls &amp; Boys</td><td className="py-3 px-4">6Y / 8Y / 10Y / 12Y</td><td className="py-3 px-4">61–80</td><td className="py-3 px-4">56–68</td><td className="py-3 pl-4">Roomy for easy layering</td></tr>
              </tbody>
            </table>
          </div>
        </article>
      )}
    </section>
  );
};
