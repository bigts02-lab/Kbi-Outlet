import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, MessageSquare, RotateCcw, XCircle } from 'lucide-react';
import type { ContactInquiry, ContactTopic, RegisteredUser, ReturnRequest } from '../types/store';
import { validateReturnInput } from '../utils/storeLogic';
import { BotVerification } from './BotVerification';

interface ReturnsPageProps {
  currentUser: RegisteredUser | null;
  preDispatchCancellationEnabled: boolean;
  botProtectionEnabled?: boolean;
  initialOrderNumber?: string;
  initialEmail?: string;
  onNavigate: (path: string) => void;
  onSubmitReturn: (payload: {
    orderNumber: string;
    customerName: string;
    customerEmail: string;
    reason: string;
    details: string;
    humanToken?: string;
  }) => Promise<ReturnRequest>;
  onCancelOrderByNumber: (orderNumber: string, email: string) => Promise<void>;
  onSubmitContactCancel: (payload: {
    topic: ContactTopic;
    orderNumber?: string;
    customerName: string;
    customerEmail: string;
    message: string;
    humanToken?: string;
  }) => Promise<ContactInquiry>;
}

const RETURN_REASONS = [
  'Size exchange needed',
  'Fit not right for me',
  'Ordered multiple sizes',
  'Item arrived damaged or faulty',
  'Changed my mind',
];

export const ReturnsPage: React.FC<ReturnsPageProps> = ({
  currentUser,
  preDispatchCancellationEnabled,
  botProtectionEnabled = true,
  initialOrderNumber = '',
  initialEmail = '',
  onNavigate,
  onSubmitReturn,
  onCancelOrderByNumber,
  onSubmitContactCancel,
}) => {
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [customerName, setCustomerName] = useState(currentUser?.name ?? '');
  const [customerEmail, setCustomerEmail] = useState(initialEmail || currentUser?.email || '');
  const [reason, setReason] = useState(RETURN_REASONS[0]);
  const [details, setDetails] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [createdReturn, setCreatedReturn] = useState<ReturnRequest | null>(null);
  const [returnHumanToken, setReturnHumanToken] = useState('');
  const [returnBotReset, setReturnBotReset] = useState(0);

  const [cancelOrderNum, setCancelOrderNum] = useState(initialOrderNumber);
  const [cancelName, setCancelName] = useState(currentUser?.name ?? '');
  const [cancelEmail, setCancelEmail] = useState(initialEmail || currentUser?.email || '');
  const [cancelReasonMsg, setCancelReasonMsg] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [cancelMsg, setCancelMsg] = useState('');
  const [cancelErr, setCancelErr] = useState('');
  const [cancelHumanToken, setCancelHumanToken] = useState('');
  const [cancelBotReset, setCancelBotReset] = useState(0);

  useEffect(() => {
    if (initialOrderNumber) {
      setOrderNumber(initialOrderNumber);
      setCancelOrderNum(initialOrderNumber);
    }
    if (initialEmail) {
      setCustomerEmail(initialEmail);
      setCancelEmail(initialEmail);
    }
  }, [initialOrderNumber, initialEmail]);

  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateReturnInput({
      orderNumber,
      customerEmail,
      reason,
    });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const created = await onSubmitReturn({
        orderNumber: orderNumber.trim().toUpperCase(),
        customerName: customerName.trim() || 'KBI Customer',
        customerEmail: customerEmail.trim(),
        reason,
        details: details.trim(),
        humanToken: returnHumanToken || undefined,
      });
      setCreatedReturn(created);
      setReturnHumanToken('');
      setReturnBotReset((n) => n + 1);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit return request.';
      setErrors({ form: msg });
      if (msg.toLowerCase().includes('bot') || msg.toLowerCase().includes('verification')) {
        setReturnHumanToken('');
        setReturnBotReset((n) => n + 1);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    setCancelMsg('');
    setCancelErr('');
    if (!cancelOrderNum.trim() || !cancelEmail.includes('@')) {
      setCancelErr('Please enter both your Order Number (e.g. KBI-1042) and email address.');
      return;
    }
    setCancelling(true);
    try {
      await onCancelOrderByNumber(cancelOrderNum.trim().toUpperCase(), cancelEmail.trim());
      setCancelMsg(
        `Order #${cancelOrderNum.trim().toUpperCase()} has been cancelled. A confirmation email listing your items has been sent.`,
      );
    } catch (err) {
      setCancelErr(err instanceof Error ? err.message : 'Unable to cancel this order.');
    } finally {
      setCancelling(false);
    }
  };

  const handleContactCancelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCancelMsg('');
    setCancelErr('');
    if (!cancelOrderNum.trim() || cancelName.trim().length < 2 || !cancelEmail.includes('@') || cancelReasonMsg.trim().length < 4) {
      setCancelErr('Please fill in your name, email address, order number, and a short message.');
      return;
    }
    setCancelling(true);
    try {
      const created = await onSubmitContactCancel({
        topic: 'Order Cancellation',
        orderNumber: cancelOrderNum.trim().toUpperCase(),
        customerName: cancelName.trim(),
        customerEmail: cancelEmail.trim(),
        message: cancelReasonMsg.trim(),
        humanToken: cancelHumanToken || undefined,
      });
      setCancelMsg(
        `Cancellation message #${created.inquiryNumber} for Order #${cancelOrderNum.trim().toUpperCase()} has been sent to our support team.`,
      );
      setCancelReasonMsg('');
      setCancelHumanToken('');
      setCancelBotReset((n) => n + 1);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to send cancellation message.';
      setCancelErr(msg);
      if (msg.toLowerCase().includes('bot') || msg.toLowerCase().includes('verification')) {
        setCancelHumanToken('');
        setCancelBotReset((n) => n + 1);
      }
    } finally {
      setCancelling(false);
    }
  };

  return (
    <section className="mx-auto max-w-[1200px] bg-white px-4 py-10 sm:px-8">
      <button
        type="button"
        onClick={() => onNavigate('/shop')}
        className="mb-6 inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#57534E] uppercase hover:text-[#111113]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Shop</span>
      </button>

      <div className="mb-8 border-b border-[#E5E0D8] pb-5">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#78716C] uppercase">
          Returns &amp; Refunds
        </p>
        <h1 className="font-display mt-1 text-4xl font-semibold text-[#111113]">
          Shopping With Confidence
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#57534E]">
          We want you to be happy with your KBI Outlet order. If an item isn’t right for you, you can request a return below provided items are unworn, unwashed and in original condition with tags where applicable.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs text-[#44403C]">
          <div className="border border-[#EFECE6] px-4 py-3">
            <strong className="block text-[#111113]">Return Eligibility</strong>
            Items should be unworn, unwashed and returned within 30 days.
          </div>
          <div className="border border-[#EFECE6] px-4 py-3">
            <strong className="block text-[#111113]">How to Return</strong>
            Submit your order details below and we will reply with return instructions.
          </div>
          <div className="border border-[#EFECE6] px-4 py-3">
            <strong className="block text-[#111113]">Refunds</strong>
            Once received and checked, approved refunds are sent to your original payment method.
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Return Request Form */}
        <div className="border border-[#E5E0D8] bg-white p-6 sm:p-8 lg:col-span-7">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-[#78716C] uppercase">
            <RotateCcw className="h-4 w-4 text-[#D4B475]" />
            <span>Start a Return</span>
          </div>
          <h2 className="font-display mt-1 text-2xl font-semibold text-[#111113]">
            Submit a Return or Exchange
          </h2>

          {createdReturn ? (
            <div className="mt-6 border border-[#166534]/30 bg-[#166534]/10 p-6 text-sm text-[#166534]">
              <CheckCircle2 className="h-6 w-6" />
              <p className="mt-3 font-semibold">
                Return #{createdReturn.returnNumber} logged for Order #{createdReturn.orderNumber}.
              </p>
              <p className="mt-1 text-xs">
                A confirmation email has been sent to {createdReturn.customerEmail} with return instructions.
              </p>
              <button
                type="button"
                onClick={() => setCreatedReturn(null)}
                className="mt-4 border border-[#166534] px-4 py-2 text-xs font-semibold uppercase"
              >
                Submit Another Return
              </button>
            </div>
          ) : (
            <form onSubmit={handleReturnSubmit} className="mt-5 flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="ret-order-num" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Order Number
                  </label>
                  <input
                    id="ret-order-num"
                    type="text"
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value)}
                    placeholder="KBI-1042"
                    className="mt-1.5 min-h-[42px] w-full border border-[#D6CFC3] bg-white px-3 text-sm uppercase focus:border-[#111113] focus:outline-none"
                  />
                  {errors.orderNumber && <p className="mt-1 text-xs text-[#9E2A2B]">{errors.orderNumber}</p>}
                </div>

                <div>
                  <label htmlFor="ret-name" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Your Name
                  </label>
                  <input
                    id="ret-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your full name"
                    className="mt-1.5 min-h-[42px] w-full border border-[#D6CFC3] bg-white px-3 text-sm focus:border-[#111113] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="ret-email" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Order Email
                  </label>
                  <input
                    id="ret-email"
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 min-h-[42px] w-full border border-[#D6CFC3] bg-white px-3 text-sm focus:border-[#111113] focus:outline-none"
                  />
                  {errors.customerEmail && <p className="mt-1 text-xs text-[#9E2A2B]">{errors.customerEmail}</p>}
                </div>

                <div>
                  <label htmlFor="ret-reason" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Reason for Return
                  </label>
                  <select
                    id="ret-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="mt-1.5 min-h-[42px] w-full border border-[#D6CFC3] bg-white px-3 text-sm focus:border-[#111113] focus:outline-none"
                  >
                    {RETURN_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="ret-details" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                  Item Details &amp; Notes
                </label>
                <textarea
                  id="ret-details"
                  rows={3}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Let us know which item(s) you are returning or if you would like a different size..."
                  className="mt-1.5 w-full border border-[#D6CFC3] bg-white p-3 text-sm focus:border-[#111113] focus:outline-none"
                />
              </div>

              <BotVerification
                enabled={botProtectionEnabled}
                value={returnHumanToken}
                onVerify={setReturnHumanToken}
                resetSignal={returnBotReset}
                idPrefix="return-bot"
              />

              {errors.form && <p role="alert" className="text-xs font-medium text-[#9E2A2B]">{errors.form}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[46px] bg-[#111113] px-6 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#292524] disabled:opacity-50"
              >
                {submitting ? 'Submitting Return...' : 'Submit Return Request'}
              </button>
            </form>
          )}
        </div>

        {/* Right Column: Need to Cancel an Order? */}
        <div className="border border-[#E5E0D8] bg-white p-6 sm:p-8 lg:col-span-5">
          {preDispatchCancellationEnabled ? (
            <>
              <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-[#78716C] uppercase">
                <XCircle className="h-4 w-4 text-[#9E2A2B]" />
                <span>Order Cancellation</span>
              </div>
              <h2 className="font-display mt-1 text-2xl font-semibold text-[#111113]">
                Need to Cancel an Order?
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
                We can only cancel orders that have not yet been dispatched. If your order has already been shipped, you can return it once it arrives.
              </p>

              <form onSubmit={handleQuickCancel} className="mt-5 flex flex-col gap-4">
                <div>
                  <label htmlFor="cancel-order-num" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Order Number
                  </label>
                  <input
                    id="cancel-order-num"
                    type="text"
                    value={cancelOrderNum}
                    onChange={(e) => setCancelOrderNum(e.target.value)}
                    placeholder="KBI-1042"
                    className="mt-1.5 min-h-[42px] w-full border border-[#D6CFC3] bg-white px-3 text-sm uppercase focus:border-[#111113] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="cancel-order-email" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Email Used at Checkout
                  </label>
                  <input
                    id="cancel-order-email"
                    type="email"
                    value={cancelEmail}
                    onChange={(e) => setCancelEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 min-h-[42px] w-full border border-[#D6CFC3] bg-white px-3 text-sm focus:border-[#111113] focus:outline-none"
                  />
                </div>

                <BotVerification
                  enabled={botProtectionEnabled}
                  value={cancelHumanToken}
                  onVerify={setCancelHumanToken}
                  resetSignal={cancelBotReset}
                  idPrefix="cancel-contact-bot"
                />

                {cancelErr && (
                  <p role="alert" className="text-xs font-medium text-[#9E2A2B]">
                    {cancelErr}
                  </p>
                )}
                {cancelMsg && (
                  <p role="status" className="border border-[#166534]/30 bg-[#166534]/10 p-3 text-xs font-medium text-[#166534]">
                    {cancelMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={cancelling}
                  className="min-h-[44px] border border-[#9E2A2B] bg-white px-5 text-xs font-semibold tracking-wider text-[#9E2A2B] uppercase hover:bg-[#9E2A2B] hover:text-white disabled:opacity-50"
                >
                  {cancelling ? 'Processing Cancellation...' : 'Cancel Order'}
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-[#78716C] uppercase">
                <MessageSquare className="h-4 w-4 text-[#D4B475]" />
                <span>Order Support</span>
              </div>
              <h2 className="font-display mt-1 text-2xl font-semibold text-[#111113]">
                Contact Us to Cancel an Order
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
                If you need to cancel an order, please contact us as quickly as possible below with your order number so our team can check whether it has already been dispatched.
              </p>

              <form onSubmit={handleContactCancelSubmit} className="mt-5 flex flex-col gap-3.5">
                <div>
                  <label htmlFor="cc-order-num" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Order Number
                  </label>
                  <input
                    id="cc-order-num"
                    type="text"
                    required
                    value={cancelOrderNum}
                    onChange={(e) => setCancelOrderNum(e.target.value)}
                    placeholder="KBI-1042"
                    className="mt-1 min-h-[42px] w-full border border-[#D6CFC3] bg-white px-3 text-sm uppercase focus:border-[#111113] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="cc-name" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Full Name
                  </label>
                  <input
                    id="cc-name"
                    type="text"
                    required
                    value={cancelName}
                    onChange={(e) => setCancelName(e.target.value)}
                    placeholder="Your full name"
                    className="mt-1 min-h-[42px] w-full border border-[#D6CFC3] bg-white px-3 text-sm focus:border-[#111113] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="cc-email" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Order Email
                  </label>
                  <input
                    id="cc-email"
                    type="email"
                    required
                    value={cancelEmail}
                    onChange={(e) => setCancelEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1 min-h-[42px] w-full border border-[#D6CFC3] bg-white px-3 text-sm focus:border-[#111113] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="cc-reason" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Message
                  </label>
                  <textarea
                    id="cc-reason"
                    rows={3}
                    required
                    value={cancelReasonMsg}
                    onChange={(e) => setCancelReasonMsg(e.target.value)}
                    placeholder="Please cancel Order #KBI-1042 if it has not been dispatched yet..."
                    className="mt-1 w-full border border-[#D6CFC3] bg-white p-3 text-sm focus:border-[#111113] focus:outline-none"
                  />
                </div>

                {cancelErr && (
                  <p role="alert" className="text-xs font-medium text-[#9E2A2B]">
                    {cancelErr}
                  </p>
                )}
                {cancelMsg && (
                  <p role="status" className="border border-[#166534]/30 bg-[#166534]/10 p-3 text-xs font-medium text-[#166534]">
                    {cancelMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={cancelling}
                  className="min-h-[44px] bg-[#111113] px-5 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#292524] disabled:opacity-50"
                >
                  {cancelling ? 'Sending Message...' : 'Send Cancellation Request'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </section>
  );
};
