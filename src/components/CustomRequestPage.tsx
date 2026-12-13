import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Film,
  Gem,
  Image as ImageIcon,
  Link2,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import type {
  CurrencyCode,
  CustomProductSample,
  CustomPurchaseRequest,
  MediaItem,
  MediaKind,
  ProductCategory,
  RegisteredUser,
} from '../types/store';
import { detectMediaTypeFromUrl, validateCustomRequestInput } from '../utils/storeLogic';
import { BotVerification } from './BotVerification';
import { CustomSamplesShowcase } from './CustomSamplesShowcase';

interface CustomRequestPageProps {
  currentUser: RegisteredUser | null;
  currency: CurrencyCode;
  customOrdersEnabled: boolean;
  botProtectionEnabled?: boolean;
  customSamples: CustomProductSample[];
  initialItemTitle?: string;
  initialDepartment?: ProductCategory;
  onNavigate: (path: string) => void;
  onSubmitCustomRequest: (payload: {
    customerName: string;
    customerEmail: string;
    department: ProductCategory;
    itemTitle: string;
    preferredSize: string;
    targetBudget?: number;
    notes: string;
    referenceUrl?: string;
    sampleMedia?: MediaItem[];
    humanToken?: string;
  }) => Promise<CustomPurchaseRequest>;
}

async function uploadPublicSampleFile(file: File): Promise<MediaItem> {
  const res = await fetch('/api/public/upload-sample', {
    method: 'POST',
    headers: {
      'Content-Type': file.type || 'application/octet-stream',
      'X-File-Name': encodeURIComponent(file.name),
    },
    body: file,
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || `Upload failed for ${file.name}`);
  }
  const data = (await res.json()) as { url: string; type: MediaKind; name: string };
  return {
    id: `cust-sample-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    url: data.url,
    type: data.type,
    source: 'device',
    name: data.name || file.name,
  };
}

export const CustomRequestPage: React.FC<CustomRequestPageProps> = ({
  currentUser,
  currency,
  customOrdersEnabled,
  botProtectionEnabled = true,
  customSamples,
  initialItemTitle = '',
  initialDepartment = 'Women',
  onNavigate,
  onSubmitCustomRequest,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [customerName, setCustomerName] = useState(currentUser?.name ?? '');
  const [customerEmail, setCustomerEmail] = useState(currentUser?.email ?? '');
  const [department, setDepartment] = useState<ProductCategory>(initialDepartment);
  const [itemTitle, setItemTitle] = useState(initialItemTitle);
  const [preferredSize, setPreferredSize] = useState('M');
  const [targetBudget, setTargetBudget] = useState('');
  const [referenceUrl, setReferenceUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [sampleMedia, setSampleMedia] = useState<MediaItem[]>([]);
  const [sampleLinkUrl, setSampleLinkUrl] = useState('');
  const [uploadingSample, setUploadingSample] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [createdReq, setCreatedReq] = useState<CustomPurchaseRequest | null>(null);
  const [humanToken, setHumanToken] = useState('');
  const [botResetSignal, setBotResetSignal] = useState(0);

  useEffect(() => {
    if (initialItemTitle) setItemTitle(initialItemTitle);
    if (initialDepartment) setDepartment(initialDepartment);
  }, [initialItemTitle, initialDepartment]);

  const handleSampleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingSample(true);
    setErrors((prev) => ({ ...prev, sample: '' }));
    try {
      const uploaded: MediaItem[] = [];
      for (const file of Array.from(files).slice(0, 6)) {
        uploaded.push(await uploadPublicSampleFile(file));
      }
      setSampleMedia((prev) => [...prev, ...uploaded].slice(0, 8));
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        sample: err instanceof Error ? err.message : 'Unable to upload sample file.',
      }));
    } finally {
      setUploadingSample(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddSampleLink = () => {
    const clean = sampleLinkUrl.trim();
    if (!clean) return;
    setSampleMedia((prev) => [
      ...prev,
      {
        id: `cust-link-${Date.now()}`,
        url: clean,
        type: detectMediaTypeFromUrl(clean),
        source: 'link',
        name: clean.split('/').pop()?.split('?')[0] || 'Reference Sample',
      },
    ]);
    setSampleLinkUrl('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateCustomRequestInput({
      customerName,
      customerEmail,
      itemTitle,
    });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const created = await onSubmitCustomRequest({
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        department,
        itemTitle: itemTitle.trim(),
        preferredSize: preferredSize.trim() || 'M',
        targetBudget: targetBudget.trim() ? Number(targetBudget) : undefined,
        notes: notes.trim(),
        referenceUrl: referenceUrl.trim() || undefined,
        sampleMedia: sampleMedia.length > 0 ? sampleMedia : undefined,
        humanToken: humanToken || undefined,
      });
      setCreatedReq(created);
      setHumanToken('');
      setBotResetSignal((n) => n + 1);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit request.';
      setErrors({ form: msg });
      if (msg.toLowerCase().includes('bot') || msg.toLowerCase().includes('verification')) {
        setHumanToken('');
        setBotResetSignal((n) => n + 1);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!customOrdersEnabled) {
    return (
      <section className="mx-auto max-w-[960px] bg-white px-4 py-14 sm:px-8">
        <button
          type="button"
          onClick={() => onNavigate('/shop')}
          className="mb-6 inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#57534E] uppercase hover:text-[#111113]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Shop</span>
        </button>

        <div className="border border-[#E5E0D8] bg-white p-8 text-center sm:p-12">
          <Gem className="mx-auto h-9 w-9 text-[#D4B475]" />
          <h1 className="font-display mt-3 text-3xl font-semibold text-[#111113]">
            Custom Orders Are Currently Paused
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-sm text-[#57534E]">
            We are not taking new custom order requests at the moment. Please browse our available styles in the shop or contact us for help.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/shop')}
              className="min-h-[44px] bg-[#111113] px-6 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#292524]"
            >
              Shop Now
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/contact?topic=Custom+Orders')}
              className="min-h-[44px] border border-[#111113] bg-white px-6 text-xs font-semibold tracking-wider text-[#111113] uppercase hover:bg-[#111113] hover:text-white"
            >
              Contact Us
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="bg-white">
      <section className="mx-auto max-w-[960px] px-4 py-10 sm:px-8">
        <button
          type="button"
          onClick={() => onNavigate('/shop')}
          className="mb-6 inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#57534E] uppercase hover:text-[#111113]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Shop</span>
        </button>

        <div className="border border-[#E5E0D8] bg-white p-6 shadow-sm sm:p-10">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-[#78716C] uppercase">
            <Gem className="h-4 w-4 text-[#D4B475]" />
            <span>KBI Outlet · Custom Orders</span>
          </div>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#111113] sm:text-4xl">
            Custom Order Request &amp; Product Samples
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
            Looking for a sold-out size, a different colour or a custom clothing order? Tell us what you need and upload photos or short videos from your device so our team can check availability for you.
          </p>

          {createdReq ? (
            <div className="mt-8 border border-[#166534]/30 bg-[#166534]/10 p-6 text-sm text-[#166534]">
              <CheckCircle2 className="h-7 w-7" />
              <h2 className="font-display mt-3 text-2xl font-semibold text-[#111113]">
                Request #{createdReq.requestNumber} Received
              </h2>
              <p className="mt-2 text-sm text-[#44403C]">
                Our team received your request for <strong>{createdReq.itemTitle}</strong> ({createdReq.department}, Size {createdReq.preferredSize})
                {createdReq.sampleMedia?.length ? ` with ${createdReq.sampleMedia.length} sample(s) attached` : ''}. A confirmation email has been sent to{' '}
                <strong>{createdReq.customerEmail}</strong>.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setCreatedReq(null);
                    setItemTitle('');
                    setNotes('');
                    setSampleMedia([]);
                  }}
                  className="min-h-[42px] bg-[#111113] px-5 text-xs font-semibold tracking-wider text-white uppercase"
                >
                  Submit Another Request
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/account')}
                  className="min-h-[42px] border border-[#111113] bg-white px-5 text-xs font-semibold tracking-wider text-[#111113] uppercase"
                >
                  View in Account
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-7 flex flex-col gap-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="creq-name" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Your Name
                  </label>
                  <input
                    id="creq-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your full name"
                    className="mt-1.5 min-h-[44px] w-full border border-[#D6CFC3] bg-white px-3.5 text-sm focus:border-[#111113] focus:outline-none"
                  />
                  {errors.customerName && <p className="mt-1 text-xs text-[#9E2A2B]">{errors.customerName}</p>}
                </div>

                <div>
                  <label htmlFor="creq-email" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Email Address
                  </label>
                  <input
                    id="creq-email"
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 min-h-[44px] w-full border border-[#D6CFC3] bg-white px-3.5 text-sm focus:border-[#111113] focus:outline-none"
                  />
                  {errors.customerEmail && <p className="mt-1 text-xs text-[#9E2A2B]">{errors.customerEmail}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="creq-dept" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Collection
                  </label>
                  <select
                    id="creq-dept"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value as ProductCategory)}
                    className="mt-1.5 min-h-[44px] w-full border border-[#D6CFC3] bg-white px-3 text-sm focus:border-[#111113] focus:outline-none"
                  >
                    <option value="Women">Women</option>
                    <option value="Men">Men</option>
                    <option value="Girls">Girls</option>
                    <option value="Boys">Boys</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="creq-size" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Preferred Size
                  </label>
                  <input
                    id="creq-size"
                    type="text"
                    value={preferredSize}
                    onChange={(e) => setPreferredSize(e.target.value)}
                    placeholder="XS, M, 8Y..."
                    className="mt-1.5 min-h-[44px] w-full border border-[#D6CFC3] bg-white px-3 text-sm focus:border-[#111113] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="creq-budget" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Target Budget ({currency})
                  </label>
                  <input
                    id="creq-budget"
                    type="number"
                    min="1"
                    step="1"
                    value={targetBudget}
                    onChange={(e) => setTargetBudget(e.target.value)}
                    placeholder="150"
                    className="tabular-nums mt-1.5 min-h-[44px] w-full border border-[#D6CFC3] bg-white px-3 text-sm focus:border-[#111113] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="creq-item" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                  What Item Are You Looking For?
                </label>
                <input
                  id="creq-item"
                  type="text"
                  value={itemTitle}
                  onChange={(e) => setItemTitle(e.target.value)}
                  placeholder="e.g. Belted Stone Trench Coat in Size S or Navy Party Set"
                  className="mt-1.5 min-h-[44px] w-full border border-[#D6CFC3] bg-white px-3.5 text-sm focus:border-[#111113] focus:outline-none"
                />
                {errors.itemTitle && <p className="mt-1 text-xs text-[#9E2A2B]">{errors.itemTitle}</p>}
              </div>

              {/* Customer Sample Photo / Video Upload */}
              <div className="border border-dashed border-[#C7BFB2] bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#111113]">
                      Submit Product Samples (Photos or Videos)
                    </p>
                    <p className="mt-0.5 text-xs text-[#78716C]">
                      Upload sample photos or short videos from your device or paste a direct link.
                    </p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,video/*"
                    multiple
                    onChange={(e) => void handleSampleFiles(e.target.files)}
                    className="sr-only"
                    id="customer-sample-upload"
                  />
                  <button
                    type="button"
                    disabled={uploadingSample}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-[38px] items-center gap-2 bg-[#111113] px-4 text-xs font-semibold text-white hover:bg-[#292524] disabled:opacity-50"
                  >
                    <UploadCloud className="h-3.5 w-3.5" />
                    <span>{uploadingSample ? 'Uploading Sample...' : 'Upload Sample Photos / Videos'}</span>
                  </button>
                </div>

                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <Link2 className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#78716C]" />
                    <input
                      type="url"
                      value={sampleLinkUrl}
                      onChange={(e) => setSampleLinkUrl(e.target.value)}
                      placeholder="https://example.com/sample-photo.jpg"
                      className="min-h-[38px] w-full border border-[#D6CFC3] bg-white pr-3 pl-9 text-xs focus:border-[#111113] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddSampleLink}
                    className="min-h-[38px] border border-[#111113] bg-white px-4 text-xs font-semibold text-[#111113] hover:bg-[#111113] hover:text-white"
                  >
                    Add Sample Link
                  </button>
                </div>

                {errors.sample && <p className="mt-2 text-xs text-[#9E2A2B]">{errors.sample}</p>}

                {sampleMedia.length > 0 && (
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {sampleMedia.map((m, idx) => (
                      <div key={m.id} className="relative border border-[#E5E0D8] bg-white p-1.5">
                        <div className="aspect-[4/3] w-full overflow-hidden bg-white">
                          {m.type === 'video' ? (
                            <video src={m.url} muted controls playsInline className="h-full w-full object-cover" />
                          ) : (
                            <img src={m.url} alt={m.name || 'Sample'} referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                          )}
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#57534E]">
                          <span className="inline-flex items-center gap-1 truncate">
                            {m.type === 'video' ? <Film className="h-3 w-3" /> : <ImageIcon className="h-3 w-3" />}
                            Sample {idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => setSampleMedia((prev) => prev.filter((_, i) => i !== idx))}
                            aria-label={`Remove sample ${idx + 1}`}
                            className="text-[#78716C] hover:text-[#9E2A2B]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="creq-ref" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                  Reference Link (Optional)
                </label>
                <input
                  id="creq-ref"
                  type="url"
                  value={referenceUrl}
                  onChange={(e) => setReferenceUrl(e.target.value)}
                  placeholder="https://..."
                  className="mt-1.5 min-h-[44px] w-full border border-[#D6CFC3] bg-white px-3.5 text-sm focus:border-[#111113] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="creq-notes" className="block text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                  Colour, Size &amp; Timing Notes
                </label>
                <textarea
                  id="creq-notes"
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Include preferred colour, size, or when you need your order..."
                  className="mt-1.5 w-full border border-[#D6CFC3] bg-white p-3.5 text-sm focus:border-[#111113] focus:outline-none"
                />
              </div>

              <BotVerification
                enabled={botProtectionEnabled}
                value={humanToken}
                onVerify={setHumanToken}
                resetSignal={botResetSignal}
                idPrefix="custom-req-bot"
              />

              {errors.form && <p role="alert" className="text-xs font-medium text-[#9E2A2B]">{errors.form}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 bg-[#111113] px-7 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-[#292524] disabled:opacity-50"
              >
                <Gem className="h-4 w-4 text-[#D4B475]" />
                <span>{submitting ? 'Sending Request...' : 'Send Custom Order Request'}</span>
              </button>
            </form>
          )}
        </div>
      </section>

      <CustomSamplesShowcase
        samples={customSamples}
        currency={currency}
        customOrdersEnabled={customOrdersEnabled}
        onRequestSimilar={(title, dept) => {
          setItemTitle(title);
          setDepartment(dept);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
};
