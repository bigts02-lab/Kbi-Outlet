import React, { useState } from 'react';
import { ExternalLink, Eye, EyeOff, Film, Plus, Trash2 } from 'lucide-react';
import type {
  CustomProductSample,
  CustomPurchaseRequest,
  MediaItem,
  ProductCategory,
  SiteSettings,
} from '../../types/store';
import { formatPrice, isSafeHttpUrl } from '../../utils/storeLogic';
import { AdminMediaPicker } from '../AdminMediaPicker';

interface AdminRequestsSamplesTabProps {
  adminToken: string;
  customRequests: CustomPurchaseRequest[];
  customSamples: CustomProductSample[];
  settings: SiteSettings;
  onUpdateCustomRequest: (
    id: string,
    status: CustomPurchaseRequest['status'],
    adminResponse?: string,
  ) => Promise<void>;
  onCreateCustomSample: (input: Omit<CustomProductSample, 'id' | 'createdAt'>) => Promise<void>;
  onUpdateCustomSample: (id: string, patch: Partial<CustomProductSample>) => Promise<void>;
  onDeleteCustomSample: (id: string) => Promise<void>;
  onUpdateSettings: (patch: Partial<SiteSettings>) => Promise<void>;
  flashStatus: (msg: string) => void;
}

export const AdminRequestsSamplesTab: React.FC<AdminRequestsSamplesTabProps> = ({
  adminToken,
  customRequests,
  customSamples,
  settings,
  onUpdateCustomRequest,
  onCreateCustomSample,
  onUpdateCustomSample,
  onDeleteCustomSample,
  onUpdateSettings,
  flashStatus,
}) => {
  const [requestNotes, setRequestNotes] = useState<Record<string, string>>({});

  // Storefront Custom Samples form
  const [sampleTitle, setSampleTitle] = useState('');
  const [sampleDept, setSampleDept] = useState<ProductCategory>('Women');
  const [sampleTurnaround, setSampleTurnaround] = useState('14–21 days turnaround');
  const [sampleFabricNote, setSampleFabricNote] = useState('');
  const [sampleStartingPrice, setSampleStartingPrice] = useState('');
  const [sampleMedia, setSampleMedia] = useState<MediaItem[]>([]);
  const [sampleActive, setSampleActive] = useState(true);
  const [sampleErr, setSampleErr] = useState('');
  const [creatingSample, setCreatingSample] = useState(false);

  const handleCreateSample = async (e: React.FormEvent) => {
    e.preventDefault();
    setSampleErr('');
    if (!sampleTitle.trim() || !sampleFabricNote.trim() || sampleMedia.length === 0) {
      setSampleErr('Add a title, fabric notes, and at least one photo or video sample.');
      return;
    }
    const parsedPrice = sampleStartingPrice.trim() ? Number(sampleStartingPrice) : undefined;
    setCreatingSample(true);
    try {
      await onCreateCustomSample({
        title: sampleTitle.trim(),
        department: sampleDept,
        fabricNote: sampleFabricNote.trim(),
        turnaround: sampleTurnaround.trim() || '14–21 days',
        ...(parsedPrice && Number.isFinite(parsedPrice) && parsedPrice > 0
          ? { startingPrice: parsedPrice }
          : {}),
        media: sampleMedia,
        active: sampleActive,
      });
      setSampleTitle('');
      setSampleFabricNote('');
      setSampleStartingPrice('');
      setSampleMedia([]);
      setSampleActive(true);
      flashStatus('Storefront custom sample published.');
    } catch (err) {
      setSampleErr(err instanceof Error ? err.message : 'Unable to save sample.');
    } finally {
      setCreatingSample(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Custom Orders Feature Toggle */}
      <div className="flex flex-col justify-between gap-3 border border-[#E5E0D8] bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-sm font-semibold text-[#111113]">
            Custom Orders &amp; Product Samples Storefront Access
          </h2>
          <p className="mt-1 text-xs text-[#57534E]">
            Show or hide the Custom Orders request form and sample showcase across navigation and checkout.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            void onUpdateSettings({ customOrdersEnabled: !settings.customOrdersEnabled }).then(() =>
              flashStatus(
                !settings.customOrdersEnabled
                  ? 'Custom orders enabled for shoppers.'
                  : 'Custom orders temporarily paused on storefront.',
              ),
            )
          }
          className={`min-h-[38px] shrink-0 px-4 text-xs font-semibold uppercase tracking-wider ${
            settings.customOrdersEnabled
              ? 'bg-[#166534] text-white'
              : 'border border-[#D6CFC3] bg-white text-[#111113]'
          }`}
        >
          {settings.customOrdersEnabled ? 'Custom Orders Enabled' : 'Custom Orders Disabled'}
        </button>
      </div>

      {/* Storefront Custom Samples Manager */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <form
          onSubmit={handleCreateSample}
          className="border border-[#E5E0D8] bg-white p-6 xl:col-span-5"
        >
          <h2 className="font-display border-b border-[#EFECE6] pb-3 text-xl font-semibold text-[#111113]">
            Add Storefront Custom Sample
          </h2>
          <p className="mt-2 text-xs text-[#57534E]">
            Publish completed custom items and photos so shoppers can see examples before submitting a request.
          </p>

          <div className="mt-4 flex flex-col gap-3.5">
            <div>
              <label htmlFor="sample-title" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                Sample Item Name *
              </label>
              <input
                id="sample-title"
                type="text"
                value={sampleTitle}
                onChange={(e) => setSampleTitle(e.target.value)}
                placeholder="e.g. Tailored Wool Blend Overcoat"
                className="mt-1 min-h-[40px] w-full border border-[#D6CFC3] bg-white px-3 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="sample-dept" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                  Department
                </label>
                <select
                  id="sample-dept"
                  value={sampleDept}
                  onChange={(e) => setSampleDept(e.target.value as ProductCategory)}
                  className="mt-1 min-h-[40px] w-full border border-[#D6CFC3] bg-white px-3 text-sm"
                >
                  <option value="Women">Women</option>
                  <option value="Men">Men</option>
                  <option value="Girls">Girls</option>
                  <option value="Boys">Boys</option>
                </select>
              </div>
              <div>
                <label htmlFor="sample-lead" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                  Turnaround
                </label>
                <input
                  id="sample-lead"
                  type="text"
                  value={sampleTurnaround}
                  onChange={(e) => setSampleTurnaround(e.target.value)}
                  className="mt-1 min-h-[40px] w-full border border-[#D6CFC3] bg-white px-3 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="sample-price" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                Starting Guide Price (Optional)
              </label>
              <input
                id="sample-price"
                type="number"
                min="0"
                step="0.01"
                value={sampleStartingPrice}
                onChange={(e) => setSampleStartingPrice(e.target.value)}
                placeholder="e.g. 290"
                className="tabular-nums mt-1 min-h-[40px] w-full border border-[#D6CFC3] bg-white px-3 text-sm"
              />
            </div>

            <div>
              <label htmlFor="sample-desc" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                Fabric &amp; Fit Notes *
              </label>
              <textarea
                id="sample-desc"
                rows={3}
                value={sampleFabricNote}
                onChange={(e) => setSampleFabricNote(e.target.value)}
                placeholder="Describe fabric type, colour choices, and sizing options..."
                className="mt-1 w-full border border-[#D6CFC3] bg-white p-3 text-sm"
              />
            </div>

            <AdminMediaPicker
              items={sampleMedia}
              onChange={setSampleMedia}
              multiple
              label="Sample Photos & Videos (Device or URL) *"
              adminToken={adminToken}
            />

            <label className="flex cursor-pointer items-center gap-2 text-xs text-[#44403C]">
              <input
                type="checkbox"
                checked={sampleActive}
                onChange={(e) => setSampleActive(e.target.checked)}
                className="h-4 w-4 accent-[#111113]"
              />
              <span>Visible immediately on storefront custom page</span>
            </label>

            {sampleErr && <p className="text-xs font-medium text-[#9E2A2B]">{sampleErr}</p>}

            <button
              type="submit"
              disabled={creatingSample}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 bg-[#111113] px-5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#292524] disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              <span>{creatingSample ? 'Publishing...' : 'Publish Custom Sample'}</span>
            </button>
          </div>
        </form>

        <div className="border border-[#E5E0D8] bg-white p-6 xl:col-span-7">
          <h3 className="font-display border-b border-[#EFECE6] pb-3 text-xl font-semibold text-[#111113]">
            Storefront Custom Samples ({customSamples.length})
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {customSamples.map((sample) => {
              const primary = sample.media[0];
              return (
                <div key={sample.id} className="border border-[#E5E0D8] bg-white p-4">
                  <div className="flex gap-3">
                    <div className="h-20 w-16 shrink-0 overflow-hidden border border-[#EFECE6] bg-white">
                      {primary?.type === 'video' ? (
                        <video src={primary.url} className="h-full w-full object-cover" muted />
                      ) : primary ? (
                        <img src={primary.url} alt={sample.title} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[10px] text-[#78716C]">
                          No Media
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#78716C]">
                        {sample.department} · {sample.turnaround}
                        {typeof sample.startingPrice === 'number'
                          ? ` · From ${formatPrice(sample.startingPrice, settings.currency)}`
                          : ''}
                      </p>
                      <h4 className="truncate text-sm font-semibold text-[#111113]">{sample.title}</h4>
                      <p className="mt-1 line-clamp-2 text-xs text-[#57534E]">{sample.fabricNote}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-[#EFECE6] pt-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        void onUpdateCustomSample(sample.id, { active: !sample.active }).then(() =>
                          flashStatus(
                            !sample.active
                              ? `Sample "${sample.title}" shown on storefront.`
                              : `Sample "${sample.title}" hidden from storefront.`,
                          ),
                        )
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold ${
                        sample.active
                          ? 'bg-[#166534]/10 text-[#166534]'
                          : 'border border-[#D6CFC3] text-[#57534E]'
                      }`}
                    >
                      {sample.active ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                      <span>{sample.active ? 'Shown' : 'Hidden'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        void onDeleteCustomSample(sample.id).then(() =>
                          flashStatus(`Deleted sample "${sample.title}".`),
                        )
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9E2A2B] hover:underline"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Customer Custom Purchase Requests + Client-Uploaded Sample Media */}
      <div className="border border-[#E5E0D8] bg-white p-6">
        <h2 className="font-display text-2xl font-semibold text-[#111113]">
          Customer Custom Purchase &amp; Sourcing Requests ({customRequests.length})
        </h2>
        <p className="mt-1 text-xs text-[#57534E]">
          Inspect customer-uploaded photos, videos, and reference links, then send quote updates directly by email.
        </p>

        <div className="mt-5 flex flex-col gap-4">
          {customRequests.map((req) => (
            <div key={req.id} className="border border-[#E5E0D8] bg-white p-5">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C]">
                    <span className="font-bold text-[#111113]">#{req.requestNumber}</span>
                    <span>· {req.customerName} ({req.customerEmail})</span>
                    <span>· {req.department} · Size {req.preferredSize}</span>
                  </div>
                  <h3 className="mt-1.5 text-base font-semibold text-[#111113]">{req.itemTitle}</h3>
                  <p className="mt-1 text-xs text-[#57534E]">{req.notes}</p>
                  {req.targetBudget && (
                    <p className="tabular-nums mt-1 text-xs font-semibold text-[#111113]">
                      Target Budget: {formatPrice(req.targetBudget, settings.currency)}
                    </p>
                  )}

                  {isSafeHttpUrl(req.referenceUrl) && (
                    <a
                      href={req.referenceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#111113] underline underline-offset-4"
                    >
                      <span>View Reference URL</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}

                  {req.sampleMedia && req.sampleMedia.length > 0 && (
                    <div className="mt-3">
                      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                        Customer Uploaded Samples ({req.sampleMedia.length})
                      </p>
                      <div className="flex flex-wrap gap-2.5">
                        {req.sampleMedia.map((m) => (
                          <div
                            key={m.id}
                            className="relative h-20 w-20 overflow-hidden border border-[#E5E0D8] bg-white"
                          >
                            {m.type === 'video' ? (
                              <div className="relative h-full w-full">
                                <video src={m.url} controls className="h-full w-full object-cover" />
                                <Film className="pointer-events-none absolute top-1 left-1 h-3.5 w-3.5 text-white drop-shadow" />
                              </div>
                            ) : (
                              <img src={m.url} alt={m.name || req.itemTitle} className="h-full w-full object-cover" />
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center shrink-0">
                  <input
                    type="text"
                    value={requestNotes[req.id] ?? req.adminResponse ?? ''}
                    onChange={(e) =>
                      setRequestNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                    }
                    placeholder="Quote / response note..."
                    className="min-h-[38px] border border-[#D6CFC3] bg-white px-3 text-xs sm:w-64"
                  />
                  <select
                    value={req.status}
                    aria-label={`Custom request status for ${req.requestNumber}`}
                    onChange={(e) =>
                      void onUpdateCustomRequest(
                        req.id,
                        e.target.value as CustomPurchaseRequest['status'],
                        requestNotes[req.id] ?? req.adminResponse,
                      ).then(() => flashStatus(`Custom Request #${req.requestNumber} updated.`))
                    }
                    className="min-h-[38px] border border-[#D6CFC3] bg-white px-3 text-xs font-semibold"
                  >
                    <option value="Pending Review">Pending Review</option>
                    <option value="Sourcing">Sourcing</option>
                    <option value="Quoted">Quoted</option>
                    <option value="Fulfilled">Fulfilled</option>
                    <option value="Declined">Declined</option>
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
