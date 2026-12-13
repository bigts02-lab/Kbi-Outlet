import React, { useState } from 'react';
import { MessageSquare, RotateCcw } from 'lucide-react';
import type { ContactInquiry, Order, ReturnRequest, SiteSettings } from '../../types/store';
import { formatPrice } from '../../utils/storeLogic';

interface AdminOrdersTabProps {
  orders: Order[];
  returns: ReturnRequest[];
  contactInquiries: ContactInquiry[];
  settings: SiteSettings;
  onUpdateOrderStatus: (id: string, status: Order['status']) => Promise<void>;
  onUpdateReturnStatus: (id: string, status: ReturnRequest['status'], adminNote?: string) => Promise<void>;
  onUpdateContactInquiry: (
    id: string,
    status: ContactInquiry['status'],
    staffReply?: string,
  ) => Promise<void>;
  onUpdateSettings: (patch: Partial<SiteSettings>) => Promise<void>;
  flashStatus: (msg: string) => void;
}

export const AdminOrdersTab: React.FC<AdminOrdersTabProps> = ({
  orders,
  returns,
  contactInquiries,
  settings,
  onUpdateOrderStatus,
  onUpdateReturnStatus,
  onUpdateContactInquiry,
  onUpdateSettings,
  flashStatus,
}) => {
  const [subTab, setSubTab] = useState<'orders' | 'returns' | 'inquiries'>('orders');
  const [returnNotes, setReturnNotes] = useState<Record<string, string>>({});
  const [inquiryReplies, setInquiryReplies] = useState<Record<string, string>>({});

  return (
    <div className="flex flex-col gap-5">
      {/* Pre-dispatch direct cancellation policy control */}
      <div className="flex flex-col justify-between gap-3 border border-[#E5E0D8] bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-sm font-semibold text-[#111113]">
            Pre-Dispatch Direct Order Cancellation
          </h2>
          <p className="mt-1 text-xs text-[#57534E]">
            When disabled, shoppers must submit a &ldquo;Contact Us to Cancel an Order&rdquo; request instead of cancelling orders directly.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            void onUpdateSettings({
              preDispatchCancellationEnabled: !settings.preDispatchCancellationEnabled,
            }).then(() =>
              flashStatus(
                !settings.preDispatchCancellationEnabled
                  ? 'Pre-dispatch direct order cancellation enabled.'
                  : 'Pre-dispatch cancellation switched to Contact Us form.',
              ),
            )
          }
          className={`min-h-[38px] shrink-0 px-4 text-xs font-semibold uppercase tracking-wider ${
            settings.preDispatchCancellationEnabled
              ? 'bg-[#166534] text-white'
              : 'border border-[#D6CFC3] bg-white text-[#111113]'
          }`}
        >
          {settings.preDispatchCancellationEnabled ? 'Enabled (Direct Cancel On)' : 'Disabled (Contact Us Form)'}
        </button>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E5E0D8] pb-3">
        <button
          type="button"
          onClick={() => setSubTab('orders')}
          className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider ${
            subTab === 'orders'
              ? 'bg-[#111113] text-white'
              : 'border border-[#E5E0D8] bg-white text-[#57534E]'
          }`}
        >
          Customer Orders ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('returns')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold uppercase tracking-wider ${
            subTab === 'returns'
              ? 'bg-[#111113] text-white'
              : 'border border-[#E5E0D8] bg-white text-[#57534E]'
          }`}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Returns Queue ({returns.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('inquiries')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold uppercase tracking-wider ${
            subTab === 'inquiries'
              ? 'bg-[#111113] text-white'
              : 'border border-[#E5E0D8] bg-white text-[#57534E]'
          }`}
        >
          <MessageSquare className="h-3.5 w-3.5" />
          <span>Contact &amp; Cancel Inquiries ({contactInquiries.length})</span>
        </button>
      </div>

      {subTab === 'orders' && (
        <div className="flex flex-col gap-3">
          {orders.map((order) => (
            <div
              key={order.id}
              className="flex flex-col justify-between gap-4 border border-[#E5E0D8] bg-white p-5 md:flex-row md:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C]">
                  <span className="font-bold text-[#111113]">#{order.orderNumber}</span>
                  <span>· {order.customerName}</span>
                  <span>· {order.customerEmail}</span>
                </div>
                <p className="mt-1 text-xs text-[#57534E]">{order.shippingAddress}</p>
                <p className="mt-2 text-sm text-[#111113]">
                  {order.items.map((it) => `${it.title} (${it.size} × ${it.quantity})`).join(', ')}
                </p>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <span className="tabular-nums text-base font-semibold text-[#111113]">
                  {formatPrice(order.total, settings.currency)}
                </span>
                <select
                  value={order.status}
                  aria-label={`Status for ${order.orderNumber}`}
                  onChange={(e) =>
                    void onUpdateOrderStatus(order.id, e.target.value as Order['status']).then(() =>
                      flashStatus(`Updated Order #${order.orderNumber} to ${e.target.value}.`),
                    )
                  }
                  className={`min-h-[38px] border px-3 text-xs font-semibold ${
                    order.status === 'Cancelled'
                      ? 'border-[#9E2A2B] bg-[#9E2A2B]/10 text-[#9E2A2B]'
                      : 'border-[#D6CFC3] bg-white text-[#111113]'
                  }`}
                >
                  <option value="Confirmed">Confirmed</option>
                  <option value="Preparing Shipment">Preparing Shipment</option>
                  <option value="Dispatched">Dispatched</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'returns' && (
        <div className="flex flex-col gap-3">
          {returns.map((ret) => (
            <div key={ret.id} className="border border-[#E5E0D8] bg-white p-5">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C]">
                    <span className="font-bold text-[#111113]">#{ret.returnNumber}</span>
                    <span>· Order #{ret.orderNumber}</span>
                    <span>· {ret.customerName} ({ret.customerEmail})</span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-[#111113]">{ret.reason}</p>
                  <p className="mt-1 text-xs text-[#57534E]">{ret.details}</p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center shrink-0">
                  <input
                    type="text"
                    value={returnNotes[ret.id] ?? ret.adminNote ?? ''}
                    onChange={(e) =>
                      setReturnNotes((prev) => ({ ...prev, [ret.id]: e.target.value }))
                    }
                    placeholder="Return note emailed to client..."
                    className="min-h-[38px] border border-[#D6CFC3] bg-white px-3 text-xs"
                  />
                  <select
                    value={ret.status}
                    aria-label={`Return status for ${ret.returnNumber}`}
                    onChange={(e) =>
                      void onUpdateReturnStatus(
                        ret.id,
                        e.target.value as ReturnRequest['status'],
                        returnNotes[ret.id] ?? ret.adminNote,
                      ).then(() => flashStatus(`Return #${ret.returnNumber} updated & client emailed.`))
                    }
                    className="min-h-[38px] border border-[#D6CFC3] bg-white px-3 text-xs font-semibold"
                  >
                    <option value="Requested">Requested</option>
                    <option value="Approved">Approved</option>
                    <option value="Refunded">Refunded</option>
                    <option value="Declined">Declined</option>
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'inquiries' && (
        <div className="flex flex-col gap-3">
          {contactInquiries.length === 0 ? (
            <div className="border border-[#E5E0D8] bg-white p-8 text-center text-xs text-[#78716C]">
              No cancellation or client support inquiries yet.
            </div>
          ) : (
            contactInquiries.map((inq) => (
              <div key={inq.id} className="border border-[#E5E0D8] bg-white p-5">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C]">
                      <span className="font-bold text-[#111113]">#{inq.inquiryNumber}</span>
                      <span className="border border-[#E5E0D8] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#111113]">
                        {inq.topic}
                      </span>
                      {inq.orderNumber && <span>· Order #{inq.orderNumber}</span>}
                      <span>· {inq.customerName} ({inq.customerEmail})</span>
                      {inq.customerPhone && <span>· {inq.customerPhone}</span>}
                    </div>
                    {(inq.businessName || inq.country || inq.businessType || inq.productsOfInterest || inq.estimatedQuantity) && (
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 border-l-2 border-[#D4B475] pl-3 text-xs text-[#57534E]">
                        {inq.businessName && <span>Business: <strong className="text-[#111113]">{inq.businessName}</strong></span>}
                        {inq.businessType && <span>Type: {inq.businessType}</span>}
                        {inq.country && <span>Country: {inq.country}</span>}
                        {inq.productsOfInterest && <span>Interest: {inq.productsOfInterest}</span>}
                        {inq.estimatedQuantity && <span>Qty: {inq.estimatedQuantity}</span>}
                      </div>
                    )}
                    <p className="mt-2 text-sm text-[#111113]">{inq.message}</p>
                    <p className="mt-1 text-[11px] text-[#78716C]">
                      Received {new Date(inq.createdAt).toLocaleString('en-GB')}
                    </p>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center shrink-0">
                    <input
                      type="text"
                      value={inquiryReplies[inq.id] ?? inq.staffReply ?? ''}
                      onChange={(e) =>
                        setInquiryReplies((prev) => ({ ...prev, [inq.id]: e.target.value }))
                      }
                      placeholder="Support reply emailed to customer..."
                      className="min-h-[38px] border border-[#D6CFC3] bg-white px-3 text-xs sm:w-64"
                    />
                    <select
                      value={inq.status}
                      aria-label={`Inquiry status for ${inq.inquiryNumber}`}
                      onChange={(e) =>
                        void onUpdateContactInquiry(
                          inq.id,
                          e.target.value as ContactInquiry['status'],
                          inquiryReplies[inq.id] ?? inq.staffReply,
                        ).then(() => flashStatus(`Inquiry #${inq.inquiryNumber} updated & emailed.`))
                      }
                      className="min-h-[38px] border border-[#D6CFC3] bg-white px-3 text-xs font-semibold"
                    >
                      <option value="Open">Open</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
