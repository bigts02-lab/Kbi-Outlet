import React, { useState } from 'react';
import { Mail, Percent, ShoppingBag, Trash2 } from 'lucide-react';
import type { ActivityEvent, RegisteredUser, SiteSettings } from '../../types/store';
import { formatPrice } from '../../utils/storeLogic';

interface AdminUsersTabProps {
  users: RegisteredUser[];
  events: ActivityEvent[];
  settings: SiteSettings;
  onApplyUserCartDiscount: (
    userId: string,
    discountPercent: number,
    note: string,
    notifyUser: boolean,
  ) => Promise<void>;
  onSendUserCartReminder: (userId: string) => Promise<unknown>;
  onClearUserCart: (userId: string) => Promise<void>;
  flashStatus: (msg: string) => void;
}

export const AdminUsersTab: React.FC<AdminUsersTabProps> = ({
  users,
  events,
  settings,
  onApplyUserCartDiscount,
  onSendUserCartReminder,
  onClearUserCart,
  flashStatus,
}) => {
  const [discountPctDrafts, setDiscountPctDrafts] = useState<Record<string, string>>({});
  const [discountNoteDrafts, setDiscountNoteDrafts] = useState<Record<string, string>>({});
  const [discountNotifyDrafts, setDiscountNotifyDrafts] = useState<Record<string, boolean>>({});
  const [applyingFor, setApplyingFor] = useState<string | null>(null);

  const recentCartEvents = events.filter((e) => e.type === 'add_to_cart').slice(0, 8);

  return (
    <div className="flex flex-col gap-6">
      <div className="border border-[#E5E0D8] bg-white p-6">
        <h2 className="font-display text-2xl font-semibold text-[#111113]">
          Registered Clients &amp; Shopping Bags ({users.length})
        </h2>
        <p className="mt-1 text-xs text-[#57534E]">
          Inspect every registered user&apos;s shopping bag, assign a custom bag discount, send a branded reminder copy, or clear their cart remotely.
        </p>

        <div className="mt-6 flex flex-col gap-5">
          {users.map((user) => {
            const cartCount = user.cart.reduce((s, c) => s + c.quantity, 0);
            const cartTotal = user.cart.reduce((s, c) => s + c.price * c.quantity, 0);
            const draftPct =
              discountPctDrafts[user.id] ??
              String(typeof user.cartDiscountPercent === 'number' ? user.cartDiscountPercent : 0);
            const draftNote = discountNoteDrafts[user.id] ?? (user.cartDiscountNote || '');
            const notifyChecked = discountNotifyDrafts[user.id] ?? true;

            const pctNum = Math.max(0, Math.min(90, Number(draftPct) || 0));
            const discountedTotal =
              pctNum > 0 ? Math.max(0, cartTotal - (cartTotal * pctNum) / 100) : cartTotal;

            return (
              <div key={user.id} className="border border-[#E5E0D8] bg-white p-5">
                <div className="flex flex-col justify-between gap-4 border-b border-[#EFECE6] pb-4 md:flex-row md:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-base font-semibold text-[#111113]">{user.name}</h3>
                      <span className="text-xs text-[#57534E]">{user.email}</span>
                      {user.phone && <span className="text-xs text-[#78716C]">· {user.phone}</span>}
                      {typeof user.cartDiscountPercent === 'number' && user.cartDiscountPercent > 0 && (
                        <span className="bg-[#0A0A0C] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#D4B475]">
                          -{user.cartDiscountPercent}% Bag Discount Active
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#78716C]">
                      Registered {new Date(user.createdAt).toLocaleDateString('en-GB')} · Last sign in{' '}
                      {new Date(user.lastSignInAt).toLocaleString('en-GB')}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <span className="tabular-nums border border-[#E5E0D8] bg-white px-3 py-1.5 text-xs font-semibold text-[#111113]">
                      Bag: {cartCount} item(s) · {formatPrice(cartTotal, settings.currency)}
                    </span>

                    <button
                      type="button"
                      disabled={user.cart.length === 0}
                      onClick={() =>
                        void onSendUserCartReminder(user.id).then(() =>
                          flashStatus(`Branded cart reminder email sent to ${user.email}.`),
                        )
                      }
                      className="inline-flex min-h-[38px] items-center gap-1.5 bg-[#0A0A0C] px-3.5 text-xs font-semibold text-white hover:bg-[#292524] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Mail className="h-3.5 w-3.5 text-[#D4B475]" />
                      <span>Send Cart Reminder</span>
                    </button>

                    <button
                      type="button"
                      disabled={user.cart.length === 0}
                      onClick={() =>
                        void onClearUserCart(user.id).then(() =>
                          flashStatus(`Cleared shopping bag for ${user.name}.`),
                        )
                      }
                      className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#9E2A2B]/40 bg-white px-3.5 text-xs font-semibold text-[#9E2A2B] hover:bg-[#9E2A2B] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Clear User Cart</span>
                    </button>
                  </div>
                </div>

                {user.cart.length > 0 ? (
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {user.cart.map((c, idx) => (
                      <div
                        key={`${c.productId}-${idx}`}
                        className="flex items-center justify-between gap-3 border border-[#E5E0D8] bg-white px-3 py-2 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          {c.mediaUrl && (
                            c.mediaType === 'video' ? (
                              <video
                                src={c.mediaUrl}
                                muted
                                className="h-10 w-8 shrink-0 border border-[#EFECE6] object-cover"
                              />
                            ) : (
                              <img
                                src={c.mediaUrl}
                                alt={c.title}
                                className="h-10 w-8 shrink-0 border border-[#EFECE6] object-cover"
                              />
                            )
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#111113]">{c.title}</p>
                            <p className="text-[11px] text-[#78716C]">
                              Size {c.size} · Qty {c.quantity}
                            </p>
                          </div>
                        </div>
                        <span className="tabular-nums ml-2 shrink-0 font-semibold text-[#111113]">
                          {formatPrice(c.price * c.quantity, settings.currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-[#78716C]">Cart is currently empty.</p>
                )}

                {/* Per-user custom cart discount control */}
                <div className="mt-4 border-t border-[#EFECE6] pt-4">
                  <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#44403C]">
                    <Percent className="h-3.5 w-3.5 text-[#D4B475]" />
                    <span>Assign Personal Cart Discount</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      type="number"
                      min="0"
                      max="90"
                      aria-label={`Discount percent for ${user.name}`}
                      value={draftPct}
                      onChange={(e) =>
                        setDiscountPctDrafts((prev) => ({ ...prev, [user.id]: e.target.value }))
                      }
                      className="tabular-nums min-h-[38px] w-24 border border-[#D6CFC3] bg-white px-3 text-xs font-semibold"
                    />
                    <span className="text-xs text-[#57534E]">%</span>
                    <input
                      type="text"
                      aria-label={`Discount note for ${user.name}`}
                      value={draftNote}
                      onChange={(e) =>
                        setDiscountNoteDrafts((prev) => ({ ...prev, [user.id]: e.target.value }))
                      }
                      placeholder="Concierge note (e.g. Private VIP Reduction)"
                      className="min-h-[38px] flex-1 min-w-[200px] border border-[#D6CFC3] bg-white px-3 text-xs"
                    />
                    <label className="flex cursor-pointer items-center gap-1.5 text-xs text-[#44403C]">
                      <input
                        type="checkbox"
                        checked={notifyChecked}
                        onChange={(e) =>
                          setDiscountNotifyDrafts((prev) => ({
                            ...prev,
                            [user.id]: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 accent-[#111113]"
                      />
                      <span>Email client</span>
                    </label>
                    <button
                      type="button"
                      disabled={applyingFor === user.id}
                      onClick={() => {
                        setApplyingFor(user.id);
                        void onApplyUserCartDiscount(user.id, pctNum, draftNote.trim(), notifyChecked)
                          .then(() =>
                            flashStatus(
                              pctNum > 0
                                ? `Applied ${pctNum}% personal bag discount for ${user.name}.`
                                : `Removed personal bag discount for ${user.name}.`,
                            ),
                          )
                          .finally(() => setApplyingFor(null));
                      }}
                      className="min-h-[38px] bg-[#111113] px-4 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#292524] disabled:opacity-50"
                    >
                      {applyingFor === user.id ? 'Saving...' : 'Apply Discount'}
                    </button>
                  </div>
                  {cartTotal > 0 && pctNum > 0 && (
                    <p className="mt-2 text-xs text-[#57534E]">
                      Bag total with {pctNum}% personal discount:{' '}
                      <strong className="tabular-nums text-[#111113]">
                        {formatPrice(discountedTotal, settings.currency)}
                      </strong>
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Products Added to Cart Activity Feed */}
      <div className="border border-[#E5E0D8] bg-white p-6">
        <div className="mb-4 flex items-center gap-2 border-b border-[#EFECE6] pb-3">
          <ShoppingBag className="h-4 w-4 text-[#D4B475]" />
          <h3 className="font-display text-xl font-semibold text-[#111113]">
            Recent Shopper Cart Additions ({recentCartEvents.length})
          </h3>
        </div>
        {recentCartEvents.length === 0 ? (
          <p className="text-xs text-[#78716C]">No cart additions logged yet.</p>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {recentCartEvents.map((ev) => (
              <div
                key={ev.id}
                className="flex items-center justify-between border border-[#E5E0D8] bg-white px-4 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[#111113]">{ev.summary}</p>
                  <p className="text-[11px] text-[#78716C]">
                    {ev.actorEmail || ev.actorName || 'Guest shopper'} · {new Date(ev.createdAt).toLocaleString('en-GB')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
