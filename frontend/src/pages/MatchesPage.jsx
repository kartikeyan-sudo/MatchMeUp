import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  GraduationCap,
  Heart,
  Loader2,
  Lock,
  MessageCircle,
  Sparkles
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useToast } from '../hooks/useToast';
import { api } from '../services/api';
import { MAX_MATCH_MESSAGES } from '../utils/constants';
import { formatShortDate } from '../utils/validators';

export const MatchesPage = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState('active'); // 'active' | 'locked'
  const [activeMatches, setActiveMatches] = useState([]);
  const [lockedMatches, setLockedMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadMatches = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getMatches();
      setActiveMatches(res.activeMatches || []);
      setLockedMatches(res.lockedMatches || []);
    } catch (err) {
      showToast(err.message || 'Could not load matches.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  const list = tab === 'active' ? activeMatches : lockedMatches;

  return (
    <AppShell>
      <div className="p-4 flex-1 flex flex-col">
        <div className="mb-4">
          <h1 className="text-2xl font-extrabold tracking-tight">Your Matches</h1>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            Every match has 6 introductory messages to connect and share socials.
          </p>
        </div>

        {/* Active vs Locked Segmented Control */}
        <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-[#1C1C24] border border-white/10 mb-4">
          <button
            type="button"
            onClick={() => setTab('active')}
            className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              tab === 'active'
                ? 'gradient-primary text-white shadow-glow'
                : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5" />
            Active ({activeMatches.length})
          </button>

          <button
            type="button"
            onClick={() => setTab('locked')}
            className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              tab === 'locked'
                ? 'bg-[#A855F7]/25 border border-[#A855F7]/40 text-white'
                : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            Locked ({lockedMatches.length})
          </button>
        </div>

        {loading ? (
          <div className="flex-1 flex items-center justify-center py-16">
            <Loader2 className="w-7 h-7 animate-spin text-[#FF4D79]" />
          </div>
        ) : list.length === 0 ? (
          <div className="rounded-3xl bg-[#1C1C24] border border-white/10 p-8 text-center my-auto">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-white/5 flex items-center justify-center mb-3">
              {tab === 'active' ? (
                <Heart className="w-6 h-6 text-[#FF4D79]" />
              ) : (
                <Lock className="w-6 h-6 text-[#A855F7]" />
              )}
            </div>
            <h2 className="text-base font-bold">
              {tab === 'active' ? 'No active conversations yet' : 'No locked conversations'}
            </h2>
            <p className="mt-1.5 text-xs text-[#A1A1AA] leading-relaxed">
              {tab === 'active'
                ? 'Keep swiping on Discover! When someone likes you back, they will appear here.'
                : 'Matches whose 6 introductory messages have been used move here as read-only memories.'}
            </p>
            {tab === 'active' && (
              <button
                type="button"
                onClick={() => navigate('/discover')}
                className="mt-4 px-5 py-2.5 rounded-2xl gradient-primary text-xs font-bold text-white shadow-glow"
              >
                Go to Discover
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {list.map((match) => {
              const partner = match.partner || {};
              const avatar =
                partner.photo_urls?.[0] ||
                'https://placehold.co/200x200/1C1C24/FFFFFF?text=M';
              const isLocked = match.chat_status === 'LOCKED' || match.messages_remaining <= 0;

              return (
                <button
                  key={match.match_id}
                  type="button"
                  onClick={() => navigate(`/chat/${match.match_id}`)}
                  className="w-full p-3.5 rounded-3xl bg-[#1C1C24] hover:bg-[#22222C] border border-white/10 flex items-center gap-3.5 text-left transition-all shadow-sm"
                >
                  <div className="relative w-16 h-16 rounded-2xl overflow-hidden shrink-0 border border-white/10">
                    <img
                      src={avatar}
                      alt={partner.full_name || 'Match'}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-white truncate">
                        {partner.full_name || 'Student'}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                          isLocked
                            ? 'bg-zinc-800 text-[#A1A1AA] border border-white/10'
                            : 'bg-[#FF4D79]/15 text-[#FF4D79] border border-[#FF4D79]/30'
                        }`}
                      >
                        {isLocked ? 'LOCKED' : 'ACTIVE'}
                      </span>
                    </div>

                    <div className="mt-0.5 flex items-center gap-1 text-xs text-[#A1A1AA] truncate">
                      <GraduationCap className="w-3.5 h-3.5 text-[#A855F7] shrink-0" />
                      <span className="truncate">{partner.university || 'University'}</span>
                    </div>

                    <div className="mt-1.5 flex items-center justify-between text-[11px]">
                      <span className="text-zinc-400">
                        Matched {formatShortDate(match.created_at)}
                      </span>
                      <span
                        className={`font-semibold inline-flex items-center gap-1 ${
                          isLocked ? 'text-[#A1A1AA]' : 'text-[#FF4D79]'
                        }`}
                      >
                        <Sparkles className="w-3 h-3" />
                        {match.messages_remaining}/{MAX_MATCH_MESSAGES} left
                      </span>
                    </div>
                  </div>

                  <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
};
