import React, { useRef, useState } from 'react';
import { ArrowLeft, Film, Image as ImageIcon, Link2, Trash2, UploadCloud } from 'lucide-react';
import type { MediaItem, MediaKind } from '../types/store';
import { detectMediaTypeFromUrl } from '../utils/storeLogic';

interface AdminMediaPickerProps {
  items: MediaItem[];
  onChange: (nextItems: MediaItem[]) => void;
  multiple?: boolean;
  label?: string;
  adminToken?: string;
}

export async function uploadDeviceFile(file: File, adminToken?: string): Promise<MediaItem> {
  const headers: Record<string, string> = {
    'Content-Type': file.type || 'application/octet-stream',
    'X-File-Name': encodeURIComponent(file.name),
  };
  if (adminToken) {
    headers.Authorization = `Bearer ${adminToken}`;
  }

  const response = await fetch('/api/upload', {
    method: 'POST',
    headers,
    body: file,
  });

  if (!response.ok) {
    const errBody = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || `Upload failed for ${file.name}`);
  }

  const data = (await response.json()) as {
    url: string;
    type: MediaKind;
    name: string;
  };

  return {
    id: `media-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    url: data.url,
    type: data.type,
    source: 'device',
    name: data.name || file.name,
  };
}

export const AdminMediaPicker: React.FC<AdminMediaPickerProps> = ({
  items,
  onChange,
  multiple = true,
  label = 'Product Photos & Videos',
  adminToken,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkType, setLinkType] = useState<'auto' | MediaKind>('auto');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [dragOver, setDragOver] = useState(false);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadError('');
    setUploading(true);
    try {
      const files = multiple ? Array.from(fileList) : [fileList[0]];
      const uploaded: MediaItem[] = [];
      for (const file of files) {
        const mediaItem = await uploadDeviceFile(file, adminToken);
        uploaded.push(mediaItem);
      }
      if (multiple) {
        onChange([...items, ...uploaded]);
      } else {
        onChange(uploaded);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to upload selected media.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleAddLink = () => {
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      setUploadError('Paste a valid image or video URL first.');
      return;
    }
    setUploadError('');
    const resolvedType: MediaKind =
      linkType === 'auto' ? detectMediaTypeFromUrl(trimmed) : linkType;
    const newItem: MediaItem = {
      id: `link-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      url: trimmed,
      type: resolvedType,
      source: 'link',
      name: trimmed.split('/').pop()?.split('?')[0] || 'Linked Media',
    };
    if (multiple) {
      onChange([...items, newItem]);
    } else {
      onChange([newItem]);
    }
    setLinkUrl('');
  };

  const makeCover = (idx: number) => {
    if (idx === 0) return;
    const copy = [...items];
    const [picked] = copy.splice(idx, 1);
    copy.unshift(picked);
    onChange(copy);
  };

  const removeAt = (idx: number) => {
    onChange(items.filter((_, i) => i !== idx));
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#44403C]">
          {label}
        </span>
        <span className="text-xs text-[#78716C]">
          {multiple ? `${items.length} attached (First is cover)` : items.length ? '1 attached' : 'None selected'}
        </span>
      </div>

      {/* Option 1: Select Images or Videos from Device */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center justify-center border border-dashed px-4 py-6 text-center transition-colors ${
          dragOver
            ? 'border-[#111113] bg-[#EFECE6]'
            : 'border-[#C7BFB2] bg-[#FAF9F7]'
        }`}
      >
        <UploadCloud className="h-7 w-7 text-[#57534E]" />
        <p className="mt-2 text-sm font-semibold text-[#111113]">
          Select Images &amp; Videos from Device
        </p>
        <p className="mt-1 text-xs text-[#78716C]">
          Choose photos (JPG, PNG, WebP) or videos (MP4, MOV, WebM) from your device library.
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          multiple={multiple}
          onChange={(e) => void handleFiles(e.target.files)}
          aria-label="Upload images or videos from device"
          className="sr-only"
          id={`device-media-input-${label.replace(/\s+/g, '-').toLowerCase()}`}
        />

        <button
          type="button"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          className="mt-4 inline-flex min-h-[40px] items-center gap-2 bg-[#111113] px-5 text-xs font-semibold text-[#F8F7F4] transition-colors hover:bg-[#292524] disabled:opacity-50"
        >
          <UploadCloud className="h-3.5 w-3.5" />
          <span>{uploading ? 'Uploading Media...' : 'Browse Device Photos & Videos'}</span>
        </button>
      </div>

      {/* Option 2: Add by URL Link (Optional) */}
      <div className="border border-[#E5E0D8] bg-[#FAF9F7] p-3.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#44403C]">
          <Link2 className="h-3.5 w-3.5" />
          <span>Or Add by Link (Optional)</span>
        </div>

        <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://example.com/product-photo.jpg or video.mp4"
            aria-label="Media URL link"
            className="min-h-[40px] flex-1 border border-[#D6CFC3] bg-white px-3 text-xs text-[#111113] focus:border-[#111113] focus:outline-none"
          />
          <select
            value={linkType}
            onChange={(e) => setLinkType(e.target.value as 'auto' | MediaKind)}
            aria-label="Linked media type"
            className="min-h-[40px] border border-[#D6CFC3] bg-white px-2.5 text-xs font-medium text-[#111113] focus:border-[#111113] focus:outline-none"
          >
            <option value="auto">Auto-detect</option>
            <option value="image">Image</option>
            <option value="video">Video</option>
          </select>
          <button
            type="button"
            onClick={handleAddLink}
            className="min-h-[40px] border border-[#111113] bg-white px-4 text-xs font-semibold text-[#111113] transition-colors hover:bg-[#111113] hover:text-[#F8F7F4] whitespace-nowrap shrink-0"
          >
            Add Link
          </button>
        </div>
      </div>

      {uploadError && (
        <p role="alert" className="text-xs font-medium text-[#9E2A2B]">
          {uploadError}
        </p>
      )}

      {/* Preview Strip */}
      {items.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className="group relative flex flex-col border border-[#E5E0D8] bg-white p-2"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EFECE6]">
                {item.type === 'video' ? (
                  <video
                    src={item.url}
                    muted
                    loop
                    playsInline
                    controls
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <img
                    src={item.url}
                    alt={item.name || 'Media preview'}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                )}
              </div>

              <div className="mt-2 flex items-center justify-between gap-1 text-[11px] text-[#57534E]">
                <span className="inline-flex items-center gap-1 truncate font-medium">
                  {item.type === 'video' ? (
                    <Film className="h-3 w-3 shrink-0" />
                  ) : (
                    <ImageIcon className="h-3 w-3 shrink-0" />
                  )}
                  <span className="truncate">
                    {idx === 0 && multiple ? 'Cover' : item.source === 'device' ? 'Device' : 'Link'}
                  </span>
                </span>

                <div className="flex items-center gap-1 shrink-0">
                  {multiple && idx > 0 && (
                    <button
                      type="button"
                      onClick={() => makeCover(idx)}
                      title="Set as cover"
                      aria-label={`Set item ${idx + 1} as cover`}
                      className="inline-flex h-6 w-6 items-center justify-center border border-[#D6CFC3] text-[#111113] hover:bg-[#111113] hover:text-white"
                    >
                      <ArrowLeft className="h-3 w-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeAt(idx)}
                    aria-label={`Remove media ${idx + 1}`}
                    className="inline-flex h-6 w-6 items-center justify-center border border-[#D6CFC3] text-[#78716C] hover:border-[#9E2A2B] hover:text-[#9E2A2B]"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
