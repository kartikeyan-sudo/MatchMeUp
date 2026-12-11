import React, { useRef, useState } from 'react';
import { Camera, Loader2, RefreshCw, Trash2, Plus } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../hooks/useToast';

const MAX_PHOTOS = 6;
const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export const PhotoUploader = ({ photoUrls = [], photoPublicIds = [], onChange }) => {
  const fileInputRef = useRef(null);
  const replaceIndexRef = useRef(null);
  const [busyIndex, setBusyIndex] = useState(null);
  const { showToast } = useToast();

  const handleSelectFile = (replaceIdx = null) => {
    replaceIndexRef.current = replaceIdx;
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      showToast('Please select a JPG, PNG, or WEBP image.', 'error');
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      showToast('Image must be 5 MB or smaller.', 'error');
      return;
    }

    const replaceIdx = replaceIndexRef.current;
    const isReplace = replaceIdx !== null && replaceIdx >= 0;
    const oldPublicId = isReplace ? photoPublicIds[replaceIdx] || '' : '';

    setBusyIndex(isReplace ? replaceIdx : 'new');
    try {
      const uploaded = await api.uploadImage(file, oldPublicId);
      if (isReplace) {
        const nextUrls = [...photoUrls];
        const nextIds = [...photoPublicIds];
        nextUrls[replaceIdx] = uploaded.url;
        nextIds[replaceIdx] = uploaded.public_id;
        onChange(nextUrls, nextIds);
        showToast('Photo replaced!', 'success');
      } else {
        onChange([...photoUrls, uploaded.url], [...photoPublicIds, uploaded.public_id]);
        showToast('Photo uploaded!', 'success');
      }
    } catch (err) {
      showToast(err.message || 'Photo upload failed.', 'error');
    } finally {
      setBusyIndex(null);
      replaceIndexRef.current = null;
    }
  };

  const handleDelete = async (idx) => {
    if (photoUrls.length <= 1) {
      showToast('You need at least 1 profile photo.', 'error');
      return;
    }
    const targetPublicId = photoPublicIds[idx];
    setBusyIndex(idx);
    try {
      if (targetPublicId) {
        await api.deleteImage(targetPublicId);
      }
      const nextUrls = photoUrls.filter((_, i) => i !== idx);
      const nextIds = photoPublicIds.filter((_, i) => i !== idx);
      onChange(nextUrls, nextIds);
      showToast('Photo removed.', 'info');
    } catch (err) {
      showToast(err.message || 'Could not remove photo.', 'error');
    } finally {
      setBusyIndex(null);
    }
  };

  return (
    <div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="grid grid-cols-3 gap-2.5">
        {photoUrls.map((url, idx) => {
          const isBusy = busyIndex === idx;
          return (
            <div
              key={`${url}-${idx}`}
              className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#101014] border border-white/10 group"
            >
              <img src={url} alt={`Profile ${idx + 1}`} className="w-full h-full object-cover" />
              {idx === 0 && (
                <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FF4D79] text-white">
                  Main
                </span>
              )}

              {isBusy ? (
                <div className="absolute inset-0 bg-black/65 flex items-center justify-center">
                  <Loader2 className="w-5 h-5 animate-spin text-white" />
                </div>
              ) : (
                <div className="absolute bottom-1.5 right-1.5 flex gap-1">
                  <button
                    type="button"
                    onClick={() => handleSelectFile(idx)}
                    className="p-1.5 rounded-xl bg-black/70 hover:bg-black text-white transition-colors"
                    title="Replace photo"
                    aria-label="Replace photo"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(idx)}
                    className="p-1.5 rounded-xl bg-black/70 hover:bg-rose-600 text-white transition-colors"
                    title="Delete photo"
                    aria-label="Delete photo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          );
        })}

        {photoUrls.length < MAX_PHOTOS && (
          <button
            type="button"
            disabled={busyIndex !== null}
            onClick={() => handleSelectFile(null)}
            className="aspect-[3/4] rounded-2xl border-2 border-dashed border-white/15 hover:border-[#FF4D79]/60 bg-[#101014]/60 flex flex-col items-center justify-center gap-1.5 text-[#A1A1AA] hover:text-white transition-colors"
          >
            {busyIndex === 'new' ? (
              <Loader2 className="w-5 h-5 animate-spin text-[#FF4D79]" />
            ) : (
              <>
                <div className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center">
                  {photoUrls.length === 0 ? <Camera className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                </div>
                <span className="text-[11px] font-semibold">Add Photo</span>
              </>
            )}
          </button>
        )}
      </div>

      <p className="mt-2 text-xs text-[#A1A1AA]">
        Upload 1–6 photos (JPG, PNG, or WEBP, max 5 MB each). Tap the refresh icon to replace any photo.
      </p>
    </div>
  );
};
