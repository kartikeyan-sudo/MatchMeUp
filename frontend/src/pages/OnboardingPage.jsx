import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Loader2, LocateFixed, MapPin, Plus, Sparkles } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { PhotoUploader } from '../components/PhotoUploader';
import { useAuth } from '../hooks/useAuth';
import { useGeolocation } from '../hooks/useGeolocation';
import { useToast } from '../hooks/useToast';
import { api } from '../services/api';
import {
  ACADEMIC_YEAR_OPTIONS,
  COPY,
  DISCOVERY_PREFERENCE_OPTIONS,
  DISTANCE_RADIUS_OPTIONS,
  GENDER_OPTIONS,
  INTEREST_SUGGESTIONS
} from '../utils/constants';
import { calculateAge, getMaxDobFor18, isAtLeast18 } from '../utils/validators';

export const OnboardingPage = () => {
  const { authUser, profile, needsOnboarding, refreshMe } = useAuth();
  const { locating, requestLocation } = useGeolocation();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);

  // Step 1
  const [fullName, setFullName] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('Woman');

  // Step 2
  const [university, setUniversity] = useState('');
  const [course, setCourse] = useState('');
  const [academicYear, setAcademicYear] = useState('1st Year');

  // Step 3
  const [bio, setBio] = useState('');
  const [interests, setInterests] = useState([]);
  const [customInterest, setCustomInterest] = useState('');
  const [interestedIn, setInterestedIn] = useState(['Everyone']);
  const [minAge, setMinAge] = useState(18);
  const [maxAge, setMaxAge] = useState(28);
  const [maxDistanceKm, setMaxDistanceKm] = useState(50);
  const [coords, setCoords] = useState(null);

  // Step 4
  const [photoUrls, setPhotoUrls] = useState([]);
  const [photoPublicIds, setPhotoPublicIds] = useState([]);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setDob(profile.date_of_birth || '');
      setGender(profile.gender || 'Woman');
      setUniversity(profile.university || '');
      setCourse(profile.course || '');
      setAcademicYear(profile.academic_year || '1st Year');
      setBio(profile.bio || '');
      setInterests(profile.interests || []);
      setInterestedIn(profile.preferences?.interestedIn || ['Everyone']);
      setMinAge(profile.preferences?.minAge || 18);
      setMaxAge(profile.preferences?.maxAge || 28);
      setMaxDistanceKm(profile.preferences?.maxDistanceKm ?? 50);
      if (profile.latitude !== null && profile.latitude !== undefined && profile.longitude !== null && profile.longitude !== undefined) {
        setCoords({ latitude: profile.latitude, longitude: profile.longitude });
      }
      setPhotoUrls(profile.photo_urls || []);
      setPhotoPublicIds(profile.photo_public_ids || []);
    }
  }, [profile]);

  if (!needsOnboarding && profile?.profile_completed) {
    return <Navigate to="/discover" replace />;
  }

  const liveAge = calculateAge(dob);

  const toggleInterest = (tag) => {
    setInterests((prev) => {
      if (prev.includes(tag)) return prev.filter((item) => item !== tag);
      if (prev.length >= 10) {
        showToast('You can select up to 10 interests.', 'info');
        return prev;
      }
      return [...prev, tag];
    });
  };

  const addCustomInterest = () => {
    const clean = customInterest.trim();
    if (!clean) return;
    if (!interests.includes(clean)) {
      if (interests.length >= 10) {
        showToast('You can select up to 10 interests.', 'info');
        return;
      }
      setInterests((prev) => [...prev, clean]);
    }
    setCustomInterest('');
  };

  const togglePreference = (option) => {
    if (option === 'Everyone') {
      setInterestedIn(['Everyone']);
      return;
    }
    setInterestedIn((prev) => {
      const filtered = prev.filter((p) => p !== 'Everyone');
      if (filtered.includes(option)) {
        const next = filtered.filter((p) => p !== option);
        return next.length ? next : ['Everyone'];
      }
      return [...filtered, option];
    });
  };

  const handleNext = async () => {
    if (step === 1) {
      if (!fullName.trim()) return showToast('Please enter your full name.', 'error');
      if (!dob || !isAtLeast18(dob)) {
        return showToast('You must be at least 18 years old to join.', 'error');
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!university.trim() || !course.trim()) {
        return showToast('Please enter your university and course/department.', 'error');
      }
      setSaving(true);
      try {
        await api.createUser({
          full_name: fullName.trim(),
          date_of_birth: dob,
          gender,
          university: university.trim(),
          course: course.trim(),
          academic_year: academicYear,
          profile_completed: false
        });
        setStep(3);
      } catch (err) {
        showToast(err.message || 'Could not save user info.', 'error');
      } finally {
        setSaving(false);
      }
      return;
    }

    if (step === 3) {
      if (!bio.trim()) return showToast('Write a short bio about yourself.', 'error');
      if (interests.length === 0) return showToast('Select at least 1 interest.', 'error');
      setStep(4);
    }
  };

  const handleComplete = async () => {
    if (photoUrls.length === 0) {
      showToast('Please upload at least 1 profile photograph.', 'error');
      return;
    }
    setSaving(true);
    try {
      await api.createUser({
        full_name: fullName.trim(),
        date_of_birth: dob,
        gender,
        university: university.trim(),
        course: course.trim(),
        academic_year: academicYear,
        ...(coords ? { latitude: coords.latitude, longitude: coords.longitude } : {}),
        profile_completed: true
      });

      await api.updateProfile(authUser.id, {
        bio: bio.trim(),
        interests,
        preferences: {
          interestedIn,
          minAge: Math.max(18, Number(minAge) || 18),
          maxAge: Math.max(Number(minAge) || 18, Number(maxAge) || 30),
          maxDistanceKm: Number(maxDistanceKm) || 0
        },
        photo_urls: photoUrls,
        photo_public_ids: photoPublicIds,
        profile_completed: true
      });

      if (coords) {
        await api.updateLocation(coords).catch(() => null);
      }

      await refreshMe();
      showToast('Profile completed! Welcome to MatchMe - Up.', 'success');
      navigate('/discover', { replace: true });
    } catch (err) {
      showToast(err.message || 'Could not complete onboarding.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell hideBottomNav>
      <div className="p-4 flex-1 flex flex-col">
        {/* Progress Bar */}
        <div className="mb-5">
          <div className="flex items-center justify-between text-xs text-[#A1A1AA] mb-2">
            <span>Profile Onboarding</span>
            <span className="font-semibold text-white">Step {step} of 4</span>
          </div>
          <div className="h-2 rounded-full bg-[#1C1C24] overflow-hidden">
            <div
              className="h-full gradient-primary transition-all duration-300"
              style={{ width: `${(step / 4) * 100}%` }}
            />
          </div>
        </div>

        <div className="rounded-3xl bg-[#1C1C24] border border-white/10 p-5 shadow-card flex-1 flex flex-col justify-between">
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-extrabold">Tell us about you</h1>
                <p className="text-xs text-[#A1A1AA] mt-1">
                  Your age is calculated automatically. Only students 18+ may register.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A1A1AA] mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full px-4 py-3 rounded-2xl bg-[#101014] border border-white/10 text-sm text-white focus:outline-none focus:border-[#FF4D79]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[#A1A1AA]">Date of Birth</label>
                  {liveAge !== null && (
                    <span
                      className={`text-xs font-bold ${
                        liveAge >= 18 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      Age: {liveAge} {liveAge < 18 ? '(Must be 18+)' : ''}
                    </span>
                  )}
                </div>
                <input
                  type="date"
                  max={getMaxDobFor18()}
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl bg-[#101014] border border-white/10 text-sm text-white focus:outline-none focus:border-[#FF4D79]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A1A1AA] mb-2">Gender</label>
                <div className="grid grid-cols-2 gap-2">
                  {GENDER_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setGender(opt)}
                      className={`py-2.5 px-3 rounded-2xl text-sm font-semibold border transition-all ${
                        gender === opt
                          ? 'border-[#FF4D79] bg-[#FF4D79]/15 text-white'
                          : 'border-white/10 bg-[#101014] text-[#A1A1AA] hover:text-white'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-extrabold">Your university info</h1>
                <p className="text-xs text-[#A1A1AA] mt-1">
                  Self-declared student info. {COPY.UNOFFICIAL_DISCLAIMER}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A1A1AA] mb-1.5">
                  University / College Name
                </label>
                <input
                  type="text"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  placeholder="e.g., Delhi University"
                  className="w-full px-4 py-3 rounded-2xl bg-[#101014] border border-white/10 text-sm text-white focus:outline-none focus:border-[#FF4D79]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A1A1AA] mb-1.5">
                  Course or Department
                </label>
                <input
                  type="text"
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  placeholder="e.g., B.Tech Computer Science"
                  className="w-full px-4 py-3 rounded-2xl bg-[#101014] border border-white/10 text-sm text-white focus:outline-none focus:border-[#FF4D79]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A1A1AA] mb-1.5">
                  Academic Year
                </label>
                <select
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl bg-[#101014] border border-white/10 text-sm text-white focus:outline-none focus:border-[#FF4D79]"
                >
                  {ACADEMIC_YEAR_OPTIONS.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-extrabold">Vibe & Preferences</h1>
                <p className="text-xs text-[#A1A1AA] mt-1">
                  Share what makes you interesting and who you want to meet.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A1A1AA] mb-1.5">
                  Short Biography ({bio.length}/300)
                </label>
                <textarea
                  rows={3}
                  maxLength={300}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Late night campus chai runs, indie playlists, and hackathon sprints..."
                  className="w-full px-4 py-3 rounded-2xl bg-[#101014] border border-white/10 text-sm text-white focus:outline-none focus:border-[#FF4D79]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A1A1AA] mb-2">
                  Interests & Hobbies ({interests.length}/10)
                </label>
                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
                  {INTEREST_SUGGESTIONS.map((tag) => {
                    const selected = interests.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleInterest(tag)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all inline-flex items-center gap-1 ${
                          selected
                            ? 'border-[#FF4D79] bg-[#FF4D79]/20 text-white'
                            : 'border-white/10 bg-[#101014] text-[#A1A1AA] hover:text-white'
                        }`}
                      >
                        <Sparkles className="w-3 h-3 text-[#A855F7]" />
                        {tag}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={customInterest}
                    onChange={(e) => setCustomInterest(e.target.value)}
                    placeholder="Add custom interest..."
                    className="flex-1 px-3 py-2 rounded-xl bg-[#101014] border border-white/10 text-xs text-white focus:outline-none focus:border-[#A855F7]"
                  />
                  <button
                    type="button"
                    onClick={addCustomInterest}
                    className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A1A1AA] mb-2">
                  Show me in Discover
                </label>
                <div className="flex flex-wrap gap-2">
                  {DISCOVERY_PREFERENCE_OPTIONS.map((opt) => {
                    const active = interestedIn.includes(opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => togglePreference(opt)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                          active
                            ? 'border-[#A855F7] bg-[#A855F7]/20 text-white'
                            : 'border-white/10 bg-[#101014] text-[#A1A1AA]'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#A1A1AA] mb-1">Min Age</label>
                  <input
                    type="number"
                    min={18}
                    max={80}
                    value={minAge}
                    onChange={(e) => setMinAge(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#101014] border border-white/10 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#A1A1AA] mb-1">Max Age</label>
                  <input
                    type="number"
                    min={18}
                    max={99}
                    value={maxAge}
                    onChange={(e) => setMaxAge(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#101014] border border-white/10 text-sm text-white"
                  />
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#101014] border border-white/10 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <MapPin className="w-4 h-4 text-emerald-400" />
                    <span>Nearby Matching (Location)</span>
                  </div>
                  <button
                    type="button"
                    disabled={locating}
                    onClick={async () => {
                      try {
                        const pos = await requestLocation();
                        setCoords(pos);
                        showToast('Location captured for nearby matching!', 'success');
                      } catch (err) {
                        showToast(err.message, 'error');
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-bold text-emerald-300 flex items-center gap-1.5"
                  >
                    {locating ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <LocateFixed className="w-3.5 h-3.5" />
                    )}
                    {coords ? 'Location Saved' : 'Allow Location'}
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] text-[#A1A1AA] mb-1">Maximum Distance</label>
                  <select
                    value={maxDistanceKm}
                    onChange={(e) => setMaxDistanceKm(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-[#1C1C24] border border-white/10 text-xs text-white"
                  >
                    {DISTANCE_RADIUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-extrabold">Add your best photos</h1>
                <p className="text-xs text-[#A1A1AA] mt-1">
                  Completed profiles require at least 1 photograph before entering Discover.
                </p>
              </div>

              <PhotoUploader
                photoUrls={photoUrls}
                photoPublicIds={photoPublicIds}
                onChange={(urls, ids) => {
                  setPhotoUrls(urls);
                  setPhotoPublicIds(ids);
                }}
              />
            </div>
          )}

          {/* Footer Navigation */}
          <div className="mt-6 pt-4 border-t border-white/5 flex gap-3">
            {step > 1 && (
              <button
                type="button"
                disabled={saving}
                onClick={() => setStep((s) => s - 1)}
                className="px-4 py-3.5 rounded-2xl bg-white/5 hover:bg-white/10 text-sm font-semibold text-white flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
            )}

            {step < 4 ? (
              <button
                type="button"
                disabled={saving}
                onClick={handleNext}
                className="flex-1 py-3.5 rounded-2xl gradient-primary text-white font-bold text-sm flex items-center justify-center gap-2 shadow-glow"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    Continue <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={handleComplete}
                className="flex-1 py-3.5 rounded-2xl gradient-primary text-white font-bold text-sm flex items-center justify-center gap-2 shadow-glow"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Check className="w-4 h-4" /> Finish & Start Discovering
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
};
