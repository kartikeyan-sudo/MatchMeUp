import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, MessageCircle, Sparkles } from 'lucide-react';
import { COPY } from '../utils/constants';

export const MatchModal = ({ match, myPhoto, onStartChatting, onClose }) => {
  if (!match) return null;
  const partnerPhoto = match.partner?.photo_urls?.[0];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
      >
        <motion.div
          initial={{ scale: 0.86, opacity: 0, y: 24 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 22 }}
          className="w-full max-w-[390px] rounded-3xl bg-[#1C1C24] border border-white/15 p-6 text-center shadow-card relative overflow-hidden"
        >
          <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-64 bg-[#FF4D79]/25 blur-[90px] rounded-full" />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF4D79]/15 border border-[#FF4D79]/30 text-[#FF4D79] text-xs font-bold tracking-widest uppercase mb-4">
              <Sparkles className="w-3.5 h-3.5" /> Mutual Connection
            </div>

            <h2 className="text-3xl font-black tracking-tight gradient-text">
              {COPY.MATCH_TITLE}
            </h2>
            <p className="mt-1.5 text-base font-semibold text-white">
              {COPY.MATCH_SUBTITLE}
            </p>

            {/* Overlapping Avatars */}
            <div className="my-6 flex items-center justify-center">
              <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-[#FF4D79] shadow-glow -mr-4 bg-[#101014]">
                {myPhoto ? (
                  <img src={myPhoto} alt="You" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-sm text-[#A1A1AA]">You</div>
                )}
              </div>
              <div className="z-10 w-10 h-10 rounded-full gradient-primary flex items-center justify-center border-2 border-[#1C1C24] shadow-glow">
                <Heart className="w-5 h-5 text-white fill-white" />
              </div>
              <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-[#A855F7] shadow-purpleGlow -ml-4 bg-[#101014]">
                {partnerPhoto ? (
                  <img
                    src={partnerPhoto}
                    alt={match.partner?.full_name || 'Match'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-sm text-[#A1A1AA]">Match</div>
                )}
              </div>
            </div>

            {match.partner?.full_name && (
              <p className="text-sm font-semibold text-white mb-2">
                You & {match.partner.full_name} ({match.partner.university})
              </p>
            )}

            <p className="text-sm text-[#A1A1AA] leading-relaxed mb-6">
              {COPY.MATCH_POPUP_BODY}
            </p>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => onStartChatting(match.match_id)}
                className="w-full py-3.5 rounded-2xl gradient-primary text-white font-bold tracking-wide flex items-center justify-center gap-2 shadow-glow hover:opacity-95 active:scale-[0.99] transition-all"
              >
                <MessageCircle className="w-4 h-4" />
                START CHATTING
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-3 rounded-2xl bg-white/5 hover:bg-white/10 text-sm font-semibold text-[#A1A1AA] hover:text-white transition-colors"
              >
                Keep Swiping
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
