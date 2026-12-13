import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Mail,
  Minus,
  Percent,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import type {
  CartItem,
  CurrencyCode,
  EmailBrandStyle,
  EmailLogEntry,
  Order,
  RegisteredUser,
} from '../types/store';
import { calculateCartTotals, formatPrice } from '../utils/storeLogic';
import { BotVerification } from './BotVerification';
import { BrandedEmailPreview } from './BrandedEmailPreview';

interface BagPageProps {
  items: CartItem[];
  currency: CurrencyCode;
  activePromoCode: string;
  promoBannerEnabled: boolean;
  promoDiscountPercent: number;
  customOrdersEnabled: boolean;
  botProtectionEnabled?: boolean;
  emailStyle: EmailBrandStyle;
  currentUser: RegisteredUser | null;
  onNavigate: (path: string) => void;
  onUpdateQuantity: (productId: string, size: string, delta: number) => void;
  onRemoveItem: (productId: string, size: string) => void;
  onSendCartReminder: (email: string, humanToken?: string) => Promise<EmailLogEntry>;
  onPlaceOrder: (payload: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    shippingAddress: string;
    subtotal: number;
    discount: number;
    shipping: number;
    total: number;
    humanToken?: string;
  }) => Promise<Order>;
}

export const BagPage: React.FC<BagPageProps> = ({
  items,
  currency,
  activePromoCode,
  promoBannerEnabled,
  promoDiscountPercent,
  customOrdersEnabled,
  botProtectionEnabled = true,
  emailStyle,
  currentUser,
  onNavigate,
  onUpdateQuantity,
  onRemoveItem,
  onSendCartReminder,
  onPlaceOrder,
}) => {
  const [promoInput, setPromoInput] = useState('');
  const [reminderEmail, setReminderEmail] = useState(currentUser?.email ?? '');
  const [sendingReminder, setSendingReminder] = useState(false);
  const [reminderSentLog, setReminderSentLog] = useState<EmailLogEntry | null>(null);
  const [reminderError, setReminderError] = useState('');
  const [reminderHumanToken, setReminderHumanToken] = useState('');
  const [reminderBotReset, setReminderBotReset] = useState(0);

  const [customerName, setCustomerName] = useState(currentUser?.name ?? '');
  const [customerEmail, setCustomerEmail] = useState(currentUser?.email ?? '');
  const [customerPhone, setCustomerPhone] = useState(currentUser?.phone ?? '');
  const [shippingAddress, setShippingAddress] = useState('');
  const [placing, setPlacing] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [checkoutHumanToken, setCheckoutHumanToken] = useState('');
  const [checkoutBotReset, setCheckoutBotReset] = useState(0);

  useEffect(() => {
    if (currentUser) {
      if (!reminderEmail) setReminderEmail(currentUser.email);
      if (!customerName) setCustomerName(currentUser.name);
      if (!customerEmail) setCustomerEmail(currentUser.email);
      if (!customerPhone && currentUser.phone) setCustomerPhone(currentUser.phone);
    }
  }, [currentUser]);

  const assignedDiscountPercent = currentUser?.cartDiscountPercent ?? 0;
  const totals = calculateCartTotals(
    items,
    promoInput,
    activePromoCode,
    promoDiscountPercent,
    assignedDiscountPercent,
  );

  const handleSendReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    setReminderError('');
    setReminderSentLog(null);
    if (!reminderEmail.trim() || !reminderEmail.includes('@')) {
      setReminderError('Enter a valid email address to receive your basket copy.');
      return;
    }
    setSendingReminder(true);
    try {
      const log = await onSendCartReminder(reminderEmail.trim(), reminderHumanToken || undefined);
      setReminderSentLog(log);
      setReminderHumanToken('');
      setReminderBotReset((n) => n + 1);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to send basket reminder email.';
      setReminderError(msg);
      if (msg.toLowerCase().includes('bot') || msg.toLowerCase().includes('verification')) {
        setReminderHumanToken('');
        setReminderBotReset((n) => n + 1);
      }
    } finally {
      setSendingReminder(false);
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError('');
    if (!customerName.trim() || !customerEmail.includes('@') || !shippingAddress.trim()) {
      setCheckoutError('Please complete your name, email address, and delivery address.');
      return;
    }
    setPlacing(true);
    try {
      const order = await onPlaceOrder({
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone.trim() || 'Not provided',
        shippingAddress: shippingAddress.trim(),
        subtotal: totals.subtotal,
        discount: totals.discountAmount,
        shipping: totals.shipping,
        total: totals.total,
        humanToken: checkoutHumanToken || undefined,
      });
      setConfirmedOrder(order);
      setCheckoutHumanToken('');
      setCheckoutBotReset((n) => n + 1);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to place order right now.';
      setCheckoutError(msg);
      if (msg.toLowerCase().includes('bot') || msg.toLowerCase().includes('verification')) {
        setCheckoutHumanToken('');
        setCheckoutBotReset((n) => n + 1);
      }
    } finally {
      setPlacing(false);
    }
  };

  if (confirmedOrder) {
    return (
      <section className="mx-auto max-w-[960px] bg-white px-4 py-14 sm:px-8">
        <div className="border border-[#E5E0D8] bg-white p-8 shadow-sm">
          <CheckCircle2 className="h-10 w-10 text-[#166534]" />
          <p className="mt-4 text-xs font-semibold tracking-[0.2em] text-[#78716C] uppercase">
            Order Confirmation
          </p>
          <h1 className="font-display mt-1 text-4xl font-semibold text-[#111113]">
            Thank You, {confirmedOrder.customerName}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#44403C]">
            Order <strong className="font-semibold text-[#111113]">#{confirmedOrder.orderNumber}</strong> is confirmed for{' '}
            <strong className="tabular-nums font-semibold">{formatPrice(confirmedOrder.total, currency)}</strong>. A confirmation email listing all items in your order has been sent to{' '}
            <strong>{confirmedOrder.customerEmail}</strong>.
          </p>

          <div className="mt-6 border-t border-[#EFECE6] pt-5">
            {confirmedOrder.items.map((it, idx) => (
              <div key={`${it.productId}-${idx}`} className="flex justify-between py-2 text-sm">
                <span>
                  {it.title} (Size {it.size} × {it.quantity})
                </span>
                <span className="tabular-nums font-semibold">
                  {formatPrice(it.price * it.quantity, currency)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/account')}
              className="inline-flex min-h-[44px] items-center bg-[#111113] px-6 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#292524]"
            >
              View Order in Account
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/shop')}
              className="inline-flex min-h-[44px] items-center border border-[#111113] bg-white px-6 text-xs font-semibold tracking-wider text-[#111113] uppercase hover:bg-[#111113] hover:text-white"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-[1440px] bg-white px-4 py-10 sm:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E0D8] pb-5">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#78716C] uppercase">
            KBI Outlet · Basket
          </p>
          <h1 className="font-display mt-1 text-4xl font-semibold text-[#111113]">
            Your Basket &amp; Checkout
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/shop')}
          className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#111113] uppercase hover:text-[#78716C]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Continue Shopping</span>
        </button>
      </div>

      {items.length === 0 ? (
        <div className="border border-[#E5E0D8] bg-white px-6 py-20 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-[#A8A29E]" />
          <h2 className="font-display mt-4 text-3xl font-semibold text-[#111113]">
            Your Basket Is Empty
          </h2>
          <p className="mt-2 text-sm text-[#57534E]">
            Explore clothing for women, men, girls and boys, and find styles you’ll love.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/shop')}
              className="inline-flex min-h-[44px] items-center bg-[#111113] px-6 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#292524]"
            >
              Start Shopping
            </button>
            {customOrdersEnabled && (
              <button
                type="button"
                onClick={() => onNavigate('/custom-request')}
                className="inline-flex min-h-[44px] items-center border border-[#111113] bg-white px-6 text-xs font-semibold tracking-wider text-[#111113] uppercase hover:bg-[#111113] hover:text-white"
              >
                Custom Orders
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left: Basket Items + Email Reminder Copy */}
          <div className="flex flex-col gap-6 lg:col-span-7">
            <div className="flex flex-col gap-4">
              {items.map((item) => (
                <div
                  key={`${item.productId}-${item.size}`}
                  className="flex flex-col gap-4 border border-[#E5E0D8] bg-white p-4 sm:flex-row sm:items-center"
                >
                  <button
                    type="button"
                    onClick={() => onNavigate(`/product/${encodeURIComponent(item.productId)}`)}
                    className="h-28 w-24 shrink-0 overflow-hidden bg-white"
                  >
                    {item.mediaType === 'video' ? (
                      <video src={item.mediaUrl} muted playsInline className="h-full w-full object-cover" />
                    ) : (
                      <img
                        src={item.mediaUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top"
                      />
                    )}
                  </button>

                  <div className="flex flex-1 flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-[#78716C]">
                          {item.category} · Size {item.size}
                        </p>
                        <button
                          type="button"
                          onClick={() => onNavigate(`/product/${encodeURIComponent(item.productId)}`)}
                          className="text-left text-base font-semibold text-[#111113] hover:underline underline-offset-4"
                        >
                          {item.title}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.productId, item.size)}
                        aria-label={`Remove ${item.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center text-[#78716C] hover:text-[#9E2A2B]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="inline-flex items-center border border-[#D6CFC3] bg-white">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.productId, item.size, -1)}
                          aria-label={`Decrease quantity for ${item.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center hover:bg-[#EFECE6]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="tabular-nums w-8 text-center text-xs font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.productId, item.size, 1)}
                          aria-label={`Increase quantity for ${item.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center hover:bg-[#EFECE6]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <span className="tabular-nums text-base font-semibold text-[#111113]">
                        {formatPrice(item.price * item.quantity, currency)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Email Copy of Products in Cart */}
            <div className="border border-[#E5E0D8] bg-white p-6">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-[#78716C] uppercase">
                <Mail className="h-4 w-4 text-[#D4B475]" />
                <span>Basket Reminder</span>
              </div>
              <h2 className="font-display mt-1 text-2xl font-semibold text-[#111113]">
                Email Yourself a Copy of Your Basket
              </h2>
              <p className="mt-1 text-xs text-[#57534E]">
                Send yourself a clear KBI Outlet summary of the items, sizes and prices in your basket so you can come back to it later.
              </p>

              <form onSubmit={handleSendReminder} className="mt-4 flex flex-col gap-3">
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <label htmlFor="bag-reminder-email" className="sr-only">
                    Email address for basket copy
                  </label>
                  <input
                    id="bag-reminder-email"
                    type="email"
                    value={reminderEmail}
                    onChange={(e) => setReminderEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="min-h-[44px] flex-1 border border-[#D6CFC3] bg-white px-3.5 text-sm text-[#111113] focus:border-[#111113] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sendingReminder}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 border border-[#111113] bg-[#0A0A0C] px-5 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-[#292524] disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <Mail className="h-3.5 w-3.5 text-[#D4B475]" />
                    <span>{sendingReminder ? 'Sending Copy...' : 'Send Basket Copy Email'}</span>
                  </button>
                </div>

                <BotVerification
                  enabled={botProtectionEnabled}
                  value={reminderHumanToken}
                  onVerify={setReminderHumanToken}
                  resetSignal={reminderBotReset}
                  idPrefix="bag-reminder-bot"
                />
              </form>

              {reminderError && (
                <p role="alert" className="mt-2 text-xs font-medium text-[#9E2A2B]">
                  {reminderError}
                </p>
              )}

              {reminderSentLog && (
                <div className="mt-5">
                  <p className="mb-3 flex items-center gap-2 text-xs font-semibold text-[#166534]">
                    <CheckCircle2 className="h-4 w-4" />
                    Basket reminder email sent to {reminderSentLog.to}.
                  </p>
                  <BrandedEmailPreview style={emailStyle} logEntry={reminderSentLog} />
                </div>
              )}
            </div>
          </div>

          {/* Right: Totals & Checkout Form */}
          <div className="lg:col-span-5">
            <div className="border border-[#E5E0D8] bg-white p-6">
              <h2 className="font-display border-b border-[#EFECE6] pb-3 text-2xl font-semibold text-[#111113]">
                Order Summary
              </h2>

              {assignedDiscountPercent > 0 && (
                <div className="mt-4 flex items-center gap-2 border border-[#166534]/30 bg-[#166534]/10 px-3 py-2 text-xs font-medium text-[#166534]">
                  <Percent className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    Personal discount applied: <strong>-{assignedDiscountPercent}%</strong>
                    {currentUser?.cartDiscountNote ? ` (${currentUser.cartDiscountNote})` : ''}
                  </span>
                </div>
              )}

              <div className="mt-4 flex gap-2">
                <label htmlFor="bag-promo-code" className="sr-only">
                  Promo code
                </label>
                <input
                  id="bag-promo-code"
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder={promoBannerEnabled && activePromoCode ? `Promo code (Try ${activePromoCode})` : 'Enter promo code'}
                  className="min-h-[42px] flex-1 border border-[#D6CFC3] bg-white px-3 text-xs font-semibold uppercase focus:border-[#111113] focus:outline-none"
                />
                {totals.appliedPromo && (
                  <span className="inline-flex items-center border border-[#166534]/30 bg-[#166534]/10 px-3 text-xs font-semibold text-[#166534]">
                    -{totals.effectiveDiscountPercent}% Applied
                  </span>
                )}
              </div>

              <div className="mt-5 flex flex-col gap-2 border-t border-b border-[#EFECE6] py-4 text-sm">
                <div className="flex justify-between text-[#57534E]">
                  <span>Subtotal</span>
                  <span className="tabular-nums font-semibold text-[#111113]">
                    {formatPrice(totals.subtotal, currency)}
                  </span>
                </div>
                {totals.discountAmount > 0 && (
                  <div className="flex justify-between text-[#9E2A2B]">
                    <span>Discount ({totals.appliedPromo})</span>
                    <span className="tabular-nums font-semibold">
                      -{formatPrice(totals.discountAmount, currency)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-[#57534E]">
                  <span>Delivery</span>
                  <span className="tabular-nums font-semibold text-[#111113]">
                    {totals.shipping === 0 ? 'Free' : formatPrice(totals.shipping, currency)}
                  </span>
                </div>
                <div className="mt-2 flex justify-between border-t border-[#EFECE6] pt-3 text-base font-bold text-[#111113]">
                  <span>Total</span>
                  <span className="tabular-nums">{formatPrice(totals.total, currency)}</span>
                </div>
              </div>

              <form onSubmit={handleSubmitOrder} className="mt-6 flex flex-col gap-3.5">
                <h3 className="text-xs font-semibold tracking-wider text-[#44403C] uppercase">
                  Delivery Details
                </h3>

                <div>
                  <label htmlFor="checkout-name" className="block text-xs font-medium text-[#57534E]">
                    Full Name
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your full name"
                    className="mt-1 min-h-[42px] w-full border border-[#D6CFC3] bg-white px-3 text-sm focus:border-[#111113] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="checkout-email" className="block text-xs font-medium text-[#57534E]">
                    Email Address
                  </label>
                  <input
                    id="checkout-email"
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1 min-h-[42px] w-full border border-[#D6CFC3] bg-white px-3 text-sm focus:border-[#111113] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="checkout-phone" className="block text-xs font-medium text-[#57534E]">
                    Phone Number
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+44 7700 900123"
                    className="mt-1 min-h-[42px] w-full border border-[#D6CFC3] bg-white px-3 text-sm focus:border-[#111113] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="checkout-address" className="block text-xs font-medium text-[#57534E]">
                    Delivery Address
                  </label>
                  <textarea
                    id="checkout-address"
                    rows={2}
                    required
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="Street address, town/city, postcode"
                    className="mt-1 w-full border border-[#D6CFC3] bg-white p-3 text-sm focus:border-[#111113] focus:outline-none"
                  />
                </div>

                <BotVerification
                  enabled={botProtectionEnabled}
                  value={checkoutHumanToken}
                  onVerify={setCheckoutHumanToken}
                  resetSignal={checkoutBotReset}
                  idPrefix="bag-checkout-bot"
                />

                {checkoutError && (
                  <p role="alert" className="text-xs font-medium text-[#9E2A2B]">
                    {checkoutError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={placing}
                  className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center bg-[#111113] px-6 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-[#292524] disabled:opacity-50"
                >
                  {placing ? 'Confirming Order...' : `Proceed to Checkout · ${formatPrice(totals.total, currency)}`}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
