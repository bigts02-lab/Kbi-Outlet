import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Gem,
  LogOut,
  MessageSquare,
  Percent,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  UserCheck,
  XCircle,
} from 'lucide-react';
import type {
  CurrencyCode,
  CustomPurchaseRequest,
  Order,
  RegisteredUser,
} from '../types/store';
import { formatPrice } from '../utils/storeLogic';
import { BotVerification } from './BotVerification';
import { PasswordInput } from './PasswordInput';

interface AccountPageProps {
  currentUser: RegisteredUser | null;
  orders: Order[];
  customRequests: CustomPurchaseRequest[];
  currency: CurrencyCode;
  preDispatchCancellationEnabled: boolean;
  customOrdersEnabled: boolean;
  botProtectionEnabled?: boolean;
  onNavigate: (path: string) => void;
  onLogin: (email: string, password: string, humanToken?: string) => Promise<void>;
  onRegister: (payload: {
    name: string;
    email: string;
    phone?: string;
    password: string;
    humanToken?: string;
  }) => Promise<void>;
  onLogout: () => void;
  onRefreshAccount: () => Promise<void>;
  onCancelOrder: (orderId: string) => Promise<void>;
}

export const AccountPage: React.FC<AccountPageProps> = ({
  currentUser,
  orders,
  customRequests,
  currency,
  preDispatchCancellationEnabled,
  customOrdersEnabled,
  botProtectionEnabled = true,
  onNavigate,
  onLogin,
  onRegister,
  onLogout,
  onRefreshAccount,
  onCancelOrder,
}) => {
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginHumanToken, setLoginHumanToken] = useState('');

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regHumanToken, setRegHumanToken] = useState('');
  const [botResetSignal, setBotResetSignal] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setSubmitting(true);
    try {
      await onLogin(loginEmail.trim(), loginPassword, loginHumanToken || undefined);
      setLoginHumanToken('');
      setBotResetSignal((n) => n + 1);
      setStatusMessage('Signed in. A sign-in confirmation has been sent to your email.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.';
      setAuthError(msg);
      if (msg.toLowerCase().includes('bot') || msg.toLowerCase().includes('verification')) {
        setLoginHumanToken('');
        setBotResetSignal((n) => n + 1);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setSubmitting(true);
    try {
      await onRegister({
        name: regName.trim(),
        email: regEmail.trim(),
        phone: regPhone.trim() || undefined,
        password: regPassword,
        humanToken: regHumanToken || undefined,
      });
      setRegHumanToken('');
      setBotResetSignal((n) => n + 1);
      setStatusMessage('Account created. A welcome email from KBI Outlet has been sent to you.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to create account.';
      setAuthError(msg);
      if (msg.toLowerCase().includes('bot') || msg.toLowerCase().includes('verification')) {
        setRegHumanToken('');
        setBotResetSignal((n) => n + 1);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelOrder = async (orderId: string, orderNumber: string) => {
    setCancellingId(orderId);
    try {
      await onCancelOrder(orderId);
      setStatusMessage(`Order #${orderNumber} has been cancelled and a confirmation email was sent.`);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Could not cancel order.');
    } finally {
      setCancellingId(null);
    }
  };

  if (!currentUser) {
    return (
      <section className="mx-auto max-w-[640px] bg-white px-4 py-12 sm:px-8">
        <button
          type="button"
          onClick={() => onNavigate('/shop')}
          className="mb-6 inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#57534E] uppercase hover:text-[#111113]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Shop</span>
        </button>

        <div className="border border-[#E5E0D8] bg-white p-7 shadow-sm sm:p-9">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#78716C] uppercase">
            KBI Outlet · Account
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#111113] sm:text-4xl">
            {authTab === 'login' ? 'Sign In to Your Account' : 'Create Your Account'}
          </h1>
          <p className="mt-2 text-sm text-[#57534E]">
            Keep your basket saved across visits, track your orders, receive basket reminders and manage custom order requests.
          </p>

          <div role="tablist" aria-label="Account authentication mode" className="mt-6 grid grid-cols-2 border border-[#D6CFC3] bg-white p-1">
            <button
              type="button"
              role="tab"
              aria-selected={authTab === 'login'}
              onClick={() => {
                setAuthTab('login');
                setAuthError('');
              }}
              className={`min-h-[40px] text-xs font-semibold uppercase tracking-wider transition-colors ${
                authTab === 'login' ? 'bg-[#111113] text-white' : 'text-[#57534E] hover:text-[#111113]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authTab === 'register'}
              onClick={() => {
                setAuthTab('register');
                setAuthError('');
              }}
              className={`min-h-[40px] text-xs font-semibold uppercase tracking-wider transition-colors ${
                authTab === 'register' ? 'bg-[#111113] text-white' : 'text-[#57534E] hover:text-[#111113]'
              }`}
            >
              Create Account
            </button>
          </div>

          {authError && (
            <p role="alert" className="mt-4 border border-[#9E2A2B]/30 bg-[#9E2A2B]/10 px-3.5 py-2.5 text-xs font-medium text-[#9E2A2B]">
              {authError}
            </p>
          )}

          {authTab === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="mt-6 flex flex-col gap-4">
              <div>
                <label htmlFor="account-login-email" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                  Email Address
                </label>
                <input
                  id="account-login-email"
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5 min-h-[44px] w-full border border-[#D6CFC3] bg-white px-3.5 text-sm focus:border-[#111113] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="account-login-password" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                  Password
                </label>
                <div className="mt-1.5">
                  <PasswordInput
                    id="account-login-password"
                    required
                    value={loginPassword}
                    onChange={setLoginPassword}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                  />
                </div>
              </div>

              <BotVerification
                enabled={botProtectionEnabled}
                value={loginHumanToken}
                onVerify={setLoginHumanToken}
                resetSignal={botResetSignal}
                idPrefix="account-login-bot"
              />

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 min-h-[46px] bg-[#111113] px-6 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#292524] disabled:opacity-50"
              >
                {submitting ? 'Signing In...' : 'Sign In'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="mt-6 flex flex-col gap-4">
              <div>
                <label htmlFor="account-reg-name" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                  Full Name
                </label>
                <input
                  id="account-reg-name"
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Your full name"
                  className="mt-1.5 min-h-[44px] w-full border border-[#D6CFC3] bg-white px-3.5 text-sm focus:border-[#111113] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="account-reg-email" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                  Email Address
                </label>
                <input
                  id="account-reg-email"
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5 min-h-[44px] w-full border border-[#D6CFC3] bg-white px-3.5 text-sm focus:border-[#111113] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="account-reg-phone" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                  Phone (Optional)
                </label>
                <input
                  id="account-reg-phone"
                  type="tel"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="+44 7700 900123"
                  className="mt-1.5 min-h-[44px] w-full border border-[#D6CFC3] bg-white px-3.5 text-sm focus:border-[#111113] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="account-reg-password" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                  Create Password (6+ characters)
                </label>
                <div className="mt-1.5">
                  <PasswordInput
                    id="account-reg-password"
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={setRegPassword}
                    placeholder="Minimum 6 characters"
                    autoComplete="new-password"
                  />
                </div>
              </div>

              <BotVerification
                enabled={botProtectionEnabled}
                value={regHumanToken}
                onVerify={setRegHumanToken}
                resetSignal={botResetSignal}
                idPrefix="account-reg-bot"
              />

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 min-h-[46px] bg-[#111113] px-6 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#292524] disabled:opacity-50"
              >
                {submitting ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-[1440px] bg-white px-4 py-10 sm:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E0D8] pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center bg-[#0A0A0C] text-[#D4B475]">
            <UserCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-[#78716C] uppercase">
              Your Account
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-3xl font-semibold text-[#111113] sm:text-4xl">
                {currentUser.name}
              </h1>
              {currentUser.cartDiscountPercent && currentUser.cartDiscountPercent > 0 ? (
                <span className="inline-flex items-center gap-1 border border-[#166534]/30 bg-[#166534]/10 px-2.5 py-0.5 text-xs font-semibold text-[#166534]">
                  <Percent className="h-3 w-3" />
                  -{currentUser.cartDiscountPercent}% Personal Discount
                </span>
              ) : null}
            </div>
            <p className="text-xs text-[#57534E]">{currentUser.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void onRefreshAccount()}
            className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#D6CFC3] bg-white px-4 text-xs font-semibold text-[#111113] hover:border-[#111113]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/bag')}
            className="inline-flex min-h-[40px] items-center gap-1.5 bg-[#111113] px-4 text-xs font-semibold text-white hover:bg-[#292524]"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>View Basket ({currentUser.cart.reduce((s, c) => s + c.quantity, 0)})</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#D6CFC3] bg-white px-4 text-xs font-semibold text-[#57534E] hover:border-[#9E2A2B] hover:text-[#9E2A2B]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="mb-6 flex items-center gap-2 border border-[#166534]/30 bg-[#166534]/10 px-4 py-3 text-xs font-medium text-[#166534]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {authError && (
        <div role="alert" className="mb-6 border border-[#9E2A2B]/30 bg-[#9E2A2B]/10 px-4 py-3 text-xs font-medium text-[#9E2A2B]">
          {authError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Orders History & Cancel / Return */}
        <div className="lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[#111113]">
              Order History ({orders.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('/returns')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold underline underline-offset-4 hover:text-[#78716C]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Returns &amp; Refunds</span>
            </button>
          </div>

          {orders.length === 0 ? (
            <div className="border border-[#E5E0D8] bg-white p-8 text-center text-sm text-[#78716C]">
              No orders linked to this email yet.
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {orders.map((order) => (
                <div key={order.id} className="border border-[#E5E0D8] bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE6] pb-3">
                    <div>
                      <span className="text-sm font-bold text-[#111113]">#{order.orderNumber}</span>
                      <span className="ml-3 text-xs text-[#78716C]">
                        {new Date(order.createdAt).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <span
                      className={`px-2.5 py-1 text-[11px] font-semibold uppercase ${
                        order.status === 'Cancelled'
                          ? 'bg-[#9E2A2B]/10 text-[#9E2A2B]'
                          : 'border border-[#E5E0D8] bg-white text-[#111113]'
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>

                  <ul className="mt-3 flex flex-col gap-1.5 text-sm text-[#44403C]">
                    {order.items.map((it, idx) => (
                      <li key={`${it.productId}-${idx}`} className="flex justify-between">
                        <span>
                          {it.title} ({it.size} × {it.quantity})
                        </span>
                        <span className="tabular-nums font-medium">
                          {formatPrice(it.price * it.quantity, currency)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFECE6] pt-3">
                    <span className="tabular-nums text-sm font-bold text-[#111113]">
                      Total: {formatPrice(order.total, currency)}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {(order.status === 'Confirmed' || order.status === 'Preparing Shipment') &&
                        (preDispatchCancellationEnabled ? (
                          <button
                            type="button"
                            disabled={cancellingId === order.id}
                            onClick={() => void handleCancelOrder(order.id, order.orderNumber)}
                            className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#9E2A2B]/40 bg-white px-3 text-xs font-semibold text-[#9E2A2B] hover:bg-[#9E2A2B] hover:text-white disabled:opacity-50"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>{cancellingId === order.id ? 'Cancelling...' : 'Cancel Order'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              onNavigate(`/contact?topic=Order+Cancellation&order=${encodeURIComponent(order.orderNumber)}`)
                            }
                            className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#D6CFC3] bg-white px-3 text-xs font-semibold text-[#111113] hover:border-[#111113]"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            <span>Contact Us to Cancel</span>
                          </button>
                        ))}
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate(
                            `/returns?order=${encodeURIComponent(order.orderNumber)}&email=${encodeURIComponent(order.customerEmail)}`,
                          )
                        }
                        className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#D6CFC3] bg-white px-3 text-xs font-semibold text-[#111113] hover:border-[#111113]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Request Return</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Custom Orders */}
        <div className="lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[#111113]">
              Custom Orders ({customRequests.length})
            </h2>
            {customOrdersEnabled && (
              <button
                type="button"
                onClick={() => onNavigate('/custom-request')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold underline underline-offset-4 hover:text-[#78716C]"
              >
                <Gem className="h-3.5 w-3.5 text-[#D4B475]" />
                <span>New Request</span>
              </button>
            )}
          </div>

          {customRequests.length === 0 ? (
            <div className="border border-[#E5E0D8] bg-white p-8 text-center">
              <p className="text-sm text-[#78716C]">
                Looking for a specific size, colour or custom clothing order?
              </p>
              {customOrdersEnabled && (
                <button
                  type="button"
                  onClick={() => onNavigate('/custom-request')}
                  className="mt-4 inline-flex min-h-[40px] items-center bg-[#111113] px-5 text-xs font-semibold text-white uppercase"
                >
                  Submit Custom Request
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {customRequests.map((req) => (
                <div key={req.id} className="border border-[#E5E0D8] bg-white p-4">
                  <div className="flex items-center justify-between text-xs text-[#78716C]">
                    <span className="font-bold text-[#111113]">#{req.requestNumber}</span>
                    <span className="border border-[#E5E0D8] bg-white px-2 py-0.5 font-semibold text-[#111113]">
                      {req.status}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-[#111113]">{req.itemTitle}</p>
                  <p className="mt-1 text-xs text-[#57534E]">
                    {req.department} · Preferred Size {req.preferredSize}
                    {req.targetBudget ? ` · Target ${formatPrice(req.targetBudget, currency)}` : ''}
                  </p>
                  {req.sampleMedia && req.sampleMedia.length > 0 && (
                    <p className="mt-1 text-[11px] text-[#78716C]">
                      {req.sampleMedia.length} sample file(s) attached
                    </p>
                  )}
                  {req.adminResponse && (
                    <p className="mt-2 border-t border-[#EFECE6] pt-2 text-xs text-[#166534]">
                      Update: {req.adminResponse}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
