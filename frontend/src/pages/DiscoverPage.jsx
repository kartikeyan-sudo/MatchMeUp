import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Flame, Heart, Loader2, LocateFixed, MapPin, RefreshCw, Sparkles, X } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { SwipeCard } from '../components/SwipeCard';
import { MatchModal } from '../components/MatchModal';
import { SafetyModal } from '../components/SafetyModal';
import { useAuth } from '../hooks/useAuth';
import { useGeolocation } from '../hooks/useGeolocation';
import { useToast } from '../hooks/useToast';
import { api } from '../services/api';
import { COPY, DAILY_LIKE_LIMIT, DISTANCE_RADIUS_OPTIONS } from '../utils/constants';

export const DiscoverPage = () => {
  const { profile, dailyLikes, setDailyLikes, refreshMe } = useAuth();
  const { permission, locating, requestLocation } = useGeolocation();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [swiping, setSwiping] = useState(false);
  const [exitDirection, setExitDirection] = useState(null);
  const [matchedData, setMatchedData] = useState(null);
  const [safetyTarget, setSafetyTarget] = useState(null);
  const [maxDistanceKm, setMaxDistanceKm] = useState(
    profile?.preferences?.maxDistanceKm ?? 50
  );
  const autoSyncedRef = useRef(false);

  const hasSavedLocation =
    profile?.latitude !== null &&
    profile?.latitude !== undefined &&
    profile?.longitude !== null &&
    profile?.longitude !== undefined;

  const loadDiscover = useCallback(async (radiusOverride) => {
    setLoading(true);
    try {
      const activeRadius = radiusOverride !== undefined ? radiusOverride : maxDistanceKm;
      const res = await api.getDiscover(25, activeRadius);
      setCards(res.profiles || []);
      if (res.dailyLikes) {
        setDailyLikes(res.dailyLikes);
      }
    } catch (err) {
      showToast(err.message || 'Could not load Discover profiles.', 'error');
    } finally {
      setLoading(false);
    }
  }, [maxDistanceKm, setDailyLikes, showToast]);

  const syncLocationAndReload = useCallback(async (silent = false) => {
    try {
      const coords = await requestLocation();
      await api.updateLocation(coords);
      await refreshMe();
      await loadDiscover();
      if (!silent) {
        showToast('Location updated! Showing nearby matches first.', 'success');
      }
    } catch (err) {
      if (!silent) {
        showToast(err.message || 'Could not enable location.', 'error');
      }
    }
  }, [requestLocation, refreshMe, loadDiscover, showToast]);

  useEffect(() => {
    loadDiscover();
  }, [loadDiscover]);

  // Quietly refresh GPS coordinates on load if browser permission is already granted
  useEffect(() => {
    if (permission === 'granted' && !autoSyncedRef.current) {
      autoSyncedRef.current = true;
      syncLocationAndReload(true);
    }
  }, [permission, syncLocationAndReload]);

  const handleRadiusChange = (nextRadius) => {
    setMaxDistanceKm(nextRadius);
  };

  const likesUsed = dailyLikes?.likes_used ?? 0;
  const likesRemaining = Math.max(0, DAILY_LIKE_LIMIT - likesUsed);
  const canLike = likesUsed < DAILY_LIKE_LIMIT;

  const handleBlockedLikeAttempt = useCallback(() => {
    showToast('Daily limit of 5 Likes reached! Swipe left to pass or come back tomorrow.', 'info');
  }, [showToast]);

  const handleSwipe = async (action) => {
    if (swiping || cards.length === 0) return;
    if (action === 'LIKE' && !canLike) {
      handleBlockedLikeAttempt();
      return;
    }

    const topCard = cards[0];
    setSwiping(true);
    setExitDirection(action);

    try {
      const result = await api.recordSwipe(topCard.user_id, action);
      if (result.daily_likes) {
        setDailyLikes(result.daily_likes);
      }

      setCards((prev) => prev.filter((c) => c.user_id !== topCard.user_id));

      if (result.matched && result.match) {
        setMatchedData(result.match);
      }
    } catch (err) {
      setExitDirection(null);
      if (err.code === 'DAILY_LIKE_LIMIT_REACHED') {
        setDailyLikes((prev) => ({
          ...prev,
          likes_used: DAILY_LIKE_LIMIT,
          likes_remaining: 0,
          limit_reached: true
        }));
      }
      showToast(err.message || 'Swipe could not be recorded.', 'error');
    } finally {
      setSwiping(false);
    }
  };

  const likesPill = (
    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1C1C24] border border-white/10 text-xs font-bold">
      <Heart className="w-3.5 h-3.5 text-[#FF4D79] fill-[#FF4D79]" />
      <span>
        Daily Likes: <span className="text-[#FF4D79]">{likesUsed}</span>/{DAILY_LIKE_LIMIT}
      </span>
      <span className="text-[10px] text-[#A1A1AA] font-normal ml-0.5">
        ({likesRemaining} left)
      </span>
    </div>
  );

  const visibleCards = cards.slice(0, 2);

  return (
    <AppShell headerRight={likesPill}>
      <div className="flex-1 flex flex-col px-4 pt-3 pb-4">
        {/* Nearby Location Bar */}
        {!hasSavedLocation && permission !== 'granted' ? (
          <div className="mb-3 p-3 rounded-2xl bg-[#1C1C24] border border-white/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 flex items-center justify-center shrink-0">
                <LocateFixed className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">Find nearby students</div>
                <div className="text-[11px] text-[#A1A1AA] truncate">
                  Allow location to sort closest matches first
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={locating}
              onClick={() => syncLocationAndReload(false)}
              className="px-3 py-1.5 rounded-xl gradient-primary text-xs font-bold text-white shrink-0 flex items-center gap-1.5 shadow-glow disabled:opacity-60"
            >
              {locating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Enable'}
            </button>
          </div>
        ) : (
          <div className="mb-3 px-3 py-2 rounded-2xl bg-[#1C1C24] border border-white/10 flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={locating}
              onClick={() => syncLocationAndReload(false)}
              className="flex items-center gap-1.5 text-xs text-zinc-200 hover:text-white min-w-0"
              title="Refresh GPS location"
            >
              {locating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400 shrink-0" />
              ) : (
                <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              )}
              <span className="font-semibold truncate">
                {profile?.location_label || 'Nearby GPS active'}
              </span>
            </button>

            <select
              aria-label="Maximum distance radius"
              value={maxDistanceKm}
              onChange={(e) => handleRadiusChange(Number(e.target.value))}
              className="px-2.5 py-1 rounded-xl bg-[#101014] border border-white/10 text-[11px] font-semibold text-white focus:outline-none focus:border-[#FF4D79]"
            >
              {DISTANCE_RADIUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Daily Limit Reached Banner — users can still swipe left to Pass */}
        {!canLike && (
          <div className="mb-3 p-3.5 rounded-2xl bg-gradient-to-r from-[#FF4D79]/15 to-[#A855F7]/15 border border-[#FF4D79]/30">
            <div className="flex items-center gap-1.5 text-xs font-black tracking-wider text-[#FF4D79]">
              <Sparkles className="w-3.5 h-3.5" />
              {COPY.DAILY_LIMIT_TITLE}
            </div>
            <p className="mt-1 text-xs text-zinc-200 leading-relaxed whitespace-pre-line">
              {COPY.DAILY_LIMIT_BODY}
            </p>
          </div>
        )}

        {/* Swipe Deck */}
        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 min-h-[460px]">
            <Loader2 className="w-8 h-8 animate-spin text-[#FF4D79]" />
            <p className="text-sm text-[#A1A1AA]">Finding students near your vibe...</p>
          </div>
        ) : cards.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-6 min-h-[460px] rounded-3xl bg-[#1C1C24] border border-white/10">
            <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center shadow-glow mb-4">
              <Flame className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-xl font-extrabold">No more profiles right now</h2>
            <p className="mt-2 text-sm text-[#A1A1AA] leading-relaxed">
              You’ve seen everyone matching your current preferences{maxDistanceKm > 0 ? ` within ${maxDistanceKm} km` : ''}. Try expanding your distance or check back soon!
            </p>
            <button
              type="button"
              onClick={() => loadDiscover()}
              className="mt-5 px-5 py-3 rounded-2xl gradient-primary text-sm font-bold text-white flex items-center gap-2 shadow-glow"
            >
              <RefreshCw className="w-4 h-4" /> Refresh Discover
            </button>
          </div>
        ) : (
          <>
            <div className="relative flex-1 min-h-[470px] max-h-[580px] w-full">
              <AnimatePresence>
                {visibleCards
                  .slice()
                  .reverse()
                  .map((card, reversedIdx) => {
                    const isTop = reversedIdx === visibleCards.length - 1;
                    return (
                      <SwipeCard
                        key={card.user_id}
                        profile={card}
                        isTop={isTop}
                        canLike={canLike}
                        exitDirection={exitDirection}
                        onSwipe={handleSwipe}
                        onBlockedLikeAttempt={handleBlockedLikeAttempt}
                        onOpenSafety={(target) => setSafetyTarget(target)}
                      />
                    );
                  })}
              </AnimatePresence>
            </div>

            {/* Action Buttons */}
            <div className="mt-4 flex items-center justify-center gap-6">
              <button
                type="button"
                disabled={swiping}
                onClick={() => handleSwipe('PASS')}
                aria-label="Pass profile"
                className="w-16 h-16 rounded-full bg-[#1C1C24] border border-rose-500/35 hover:border-rose-500 hover:bg-rose-500/15 text-rose-400 flex items-center justify-center shadow-card active:scale-95 transition-all disabled:opacity-50"
              >
                <X className="w-7 h-7 stroke-[2.7]" />
              </button>

              <button
                type="button"
                disabled={swiping}
                onClick={() => (canLike ? handleSwipe('LIKE') : handleBlockedLikeAttempt())}
                aria-label="Like profile"
                className={`w-16 h-16 rounded-full flex items-center justify-center transition-all ${
                  canLike
                    ? 'gradient-primary text-white shadow-glow hover:scale-105 active:scale-95'
                    : 'bg-[#1C1C24] border border-white/10 text-zinc-600 cursor-not-allowed'
                }`}
              >
                <Heart className={`w-7 h-7 ${canLike ? 'fill-white' : ''}`} />
              </button>
            </div>
          </>
        )}
      </div>

      <MatchModal
        match={matchedData}
        myPhoto={profile?.photo_urls?.[0]}
        onStartChatting={(matchId) => {
          setMatchedData(null);
          navigate(`/chat/${matchId}`);
        }}
        onClose={() => setMatchedData(null)}
      />

      <SafetyModal
        targetUser={safetyTarget}
        onClose={() => setSafetyTarget(null)}
        onBlocked={(blockedId) => {
          setCards((prev) => prev.filter((c) => c.user_id !== blockedId));
        }}
      />
    </AppShell>
  );
};
