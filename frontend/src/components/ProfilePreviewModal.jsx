import React from 'react';
import { X } from 'lucide-react';
import { SwipeCard } from './SwipeCard';

export const ProfilePreviewModal = ({ profile, onClose }) => {
  if (!profile) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="w-full max-w-[390px] flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-white">Public Card Preview</span>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-[#1C1C24] border border-white/10 text-zinc-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="relative h-[520px] w-full">
          <SwipeCard profile={profile} isTop={true} previewOnly={true} canLike={false} />
        </div>
      </div>
    </div>
  );
};
