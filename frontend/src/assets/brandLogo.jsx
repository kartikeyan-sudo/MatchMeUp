import React from 'react';
import { Flame } from 'lucide-react';

export const BrandLogo = ({ compact = false }) => {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="w-9 h-9 rounded-2xl gradient-primary flex items-center justify-center shadow-glow">
        <Flame className="w-5 h-5 text-white fill-white" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="font-extrabold tracking-tight text-lg text-white">
            MatchMe <span className="gradient-text">- Up</span>
          </div>
          <div className="text-[10px] uppercase tracking-[0.2em] text-[#A1A1AA]">
            Swipe. Match. Connect.
          </div>
        </div>
      )}
    </div>
  );
};
