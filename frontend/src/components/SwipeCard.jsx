import React, { useState } from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import { BookOpen, GraduationCap, Info, MapPin, ShieldAlert, Sparkles } from 'lucide-react';

export const SwipeCard = ({
  profile,
  isTop,
  previewOnly = false,
  canLike,
  exitDirection,
  onSwipe,
  onBlockedLikeAttempt,
  onOpenSafety
}) => {
  const [photoIndex, setPhotoIndex] = useState(0);
  const [expandedBio, setExpandedBio] = useState(false);

  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 0, 220], [-14, 0, 14]);
  const likeOpacity = useTransform(x, [25, 110], [0, 1]);
  const passOpacity = useTransform(x, [-25, -110], [0, 1]);

  const photos = profile.photo_urls?.length
    ? profile.photo_urls
    : ['https://placehold.co/600x800/1C1C24/FFFFFF?text=MatchMe+-+Up'];

  const handlePhotoTap = (e) => {
    if (photos.length <= 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    if (clickX < rect.width * 0.4) {
      setPhotoIndex((prev) => (prev > 0 ? prev - 1 : photos.length - 1));
    } else if (clickX > rect.width * 0.6) {
      setPhotoIndex((prev) => (prev < photos.length - 1 ? prev + 1 : 0));
    }
  };

  const handleDragEnd = (_event, info) => {
    const threshold = 105;
    if (info.offset.x > threshold || info.velocity.x > 520) {
      if (!canLike) {
        onBlockedLikeAttempt?.();
        return;
      }
      onSwipe('LIKE');
    } else if (info.offset.x < -threshold || info.velocity.x < -520) {
      onSwipe('PASS');
    }
  };

  const exitX = exitDirection === 'LIKE' ? 460 : exitDirection === 'PASS' ? -460 : 0;
  const exitRotate = exitDirection === 'LIKE' ? 18 : exitDirection === 'PASS' ? -18 : 0;

  return (
    <motion.div
      style={isTop && !previewOnly ? { x, rotate } : undefined}
      drag={isTop && !previewOnly ? 'x' : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.88}
      onDragEnd={isTop && !previewOnly ? handleDragEnd : undefined}
      initial={isTop ? { scale: 0.96, opacity: 0.8 } : { scale: 0.93, opacity: 0.6, y: 14 }}
      animate={
        isTop
          ? { scale: 1, opacity: 1, y: 0 }
          : { scale: 0.94, opacity: 0.65, y: 12 }
      }
      exit={{
        x: exitX || 0,
        rotate: exitRotate || 0,
        opacity: 0,
        transition: { duration: 0.28, ease: 'easeOut' }
      }}
      transition={{ type: 'spring', stiffness: 280, damping: 24 }}
      className={`absolute inset-0 rounded-3xl overflow-hidden bg-[#1C1C24] border border-white/10 shadow-card select-none ${
        isTop ? 'z-20 cursor-grab active:cursor-grabbing' : 'z-10 pointer-events-none'
      }`}
    >
      {/* Photo Layer */}
      <div className="relative w-full h-full" onClick={isTop ? handlePhotoTap : undefined}>
        <img
          src={photos[photoIndex]}
          alt={`${profile.full_name} photo ${photoIndex + 1}`}
          draggable={false}
          className="w-full h-full object-cover object-center"
        />

        {/* Top Photo Progress Bars */}
        {photos.length > 1 && (
          <div className="absolute top-3 left-3 right-3 flex gap-1.5 z-20">
            {photos.map((_, idx) => (
              <div
                key={idx}
                className={`h-1 flex-1 rounded-full transition-all ${
                  idx === photoIndex ? 'bg-white shadow-sm' : 'bg-white/30'
                }`}
              />
            ))}
          </div>
        )}

        {/* Drag Stamps */}
        {isTop && (
          <>
            <motion.div
              style={{ opacity: likeOpacity }}
              className="absolute top-12 left-6 z-30 px-4 py-1.5 rounded-xl border-4 border-[#FF4D79] bg-[#101014]/70 -rotate-12 pointer-events-none"
            >
              <span className="text-2xl font-black tracking-widest text-[#FF4D79]">
                {canLike ? 'LIKE' : 'LIMIT'}
              </span>
            </motion.div>

            <motion.div
              style={{ opacity: passOpacity }}
              className="absolute top-12 right-6 z-30 px-4 py-1.5 rounded-xl border-4 border-rose-500 bg-[#101014]/70 rotate-12 pointer-events-none"
            >
              <span className="text-2xl font-black tracking-widest text-rose-400">PASS</span>
            </motion.div>
          </>
        )}

        {/* Safety / Report quick button */}
        {isTop && !previewOnly && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenSafety?.(profile);
            }}
            className="absolute top-7 right-3.5 z-30 p-2 rounded-full bg-[#101014]/65 border border-white/15 text-zinc-300 hover:text-white hover:bg-[#101014]/90 transition-colors"
            title="Report or Block"
            aria-label="Report or block user"
          >
            <ShieldAlert className="w-4 h-4" />
          </button>
        )}

        {/* Bottom Gradient Overlay & Student Info */}
        <div className="absolute inset-x-0 bottom-0 pt-24 pb-5 px-5 bg-gradient-to-t from-[#09090D] via-[#09090D]/85 to-transparent">
          <div className="flex items-end justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-2xl font-extrabold tracking-tight text-white">
                  {profile.full_name}
                </h2>
                <span className="text-xl font-semibold text-white/90">{profile.age}</span>
              </div>

              <div className="mt-1.5 flex flex-col gap-1 text-xs text-zinc-200">
                <div className="flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5 text-[#FF4D79] shrink-0" />
                  <span className="font-medium truncate">{profile.university}</span>
                  <span className="px-1.5 py-0.5 text-[10px] rounded-md bg-white/10 text-zinc-300 shrink-0">
                    Self-declared
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[#A1A1AA]">
                  <BookOpen className="w-3.5 h-3.5 text-[#A855F7] shrink-0" />
                  <span className="truncate">
                    {profile.course} • {profile.academic_year}
                  </span>
                </div>
                {(profile.distance_km !== null && profile.distance_km !== undefined) && (
                  <div className="flex items-center gap-1.5 text-emerald-300 font-medium">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>
                      {profile.distance_km < 1 ? 'Less than 1 km away' : `${profile.distance_km} km away`}
                      {profile.location_label ? ` • ${profile.location_label}` : ''}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setExpandedBio((v) => !v);
              }}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors shrink-0"
              aria-label="Toggle full bio"
            >
              <Info className="w-4 h-4" />
            </button>
          </div>

          {profile.bio && (
            <p
              className={`mt-2.5 text-sm text-zinc-200 leading-relaxed ${
                expandedBio ? '' : 'line-clamp-2'
              }`}
            >
              {profile.bio}
            </p>
          )}

          {profile.interests?.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(expandedBio ? profile.interests : profile.interests.slice(0, 4)).map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#1C1C24]/90 border border-white/10 text-zinc-100"
                >
                  <Sparkles className="w-2.5 h-2.5 text-[#A855F7]" />
                  {tag}
                </span>
              ))}
              {!expandedBio && profile.interests.length > 4 && (
                <span className="px-2 py-1 rounded-full text-[11px] text-[#A1A1AA] bg-white/5">
                  +{profile.interests.length - 4} more
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};
