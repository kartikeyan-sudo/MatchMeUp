import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Ban,
  Eye,
  Loader2,
  LocateFixed,
  LogOut,
  MapPin,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Unlock
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { PhotoUploader } from '../components/PhotoUploader';
import { ProfilePreviewModal } from '../components/ProfilePreviewModal';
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
import { isAtLeast18 } from '../utils/validators';

export const ProfilePage = () => {
  const { authUser, profile, refreshMe, signOut } = useAuth();
  const { locating, requestLocation } = useGeolocation();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('Woman');
  const [university, setUniversity] = useState('');
  const [course, setCourse] = useState('');
  const [academicYear, setAcademicYear] = useState('1st Year');
  const [bio, setBio] = useState('');
  const [interests, setInterests] = useState([]);
  const [customInterest, setCustomInterest] = useState('');
  const [interestedIn, setInterestedIn] = useState(['Everyone']);
  const [minAge, setMinAge] = useState(18);
  const [maxAge, setMaxAge] = useState(30);
  const [maxDistanceKm, setMaxDistanceKm] = useState(50);
  const [photoUrls, setPhotoUrls] = useState([]);
  const [photoPublicIds, setPhotoPublicIds] = useState([]);

  const [blocks, setBlocks] = useState([]);
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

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
      setMaxAge(profile.preferences?.maxAge || 30);
      setMaxDistanceKm(profile.preferences?.maxDistanceKm ?? 50);
      setPhotoUrls(profile.photo_urls || []);
      setPhotoPublicIds(profile.photo_public_ids || []);
    }
  }, [profile]);

  useEffect(() => {
    api.getBlocks().then(setBlocks).catch(() => null);
  }, []);

  const toggleInterest = (tag) => {
    setInterests((prev) =>
      prev.includes(tag)
        ? prev.filter((item) => item !== tag)
        : prev.length >= 10
        ? prev
        : [...prev, tag]
    );
  };

  const addCustomInterest = () => {
    const clean = customInterest.trim();
    if (!clean || interests.includes(clean) || interests.length >= 10) return;
    setInterests((prev) => [...prev, clean]);
    setCustomInterest('');
  };

  const togglePreference = (opt) => {
    if (opt === 'Everyone') {
      setInterestedIn(['Everyone']);
      return;
    }
    setInterestedIn((prev) => {
      const filtered = prev.filter((p) => p !== 'Everyone');
      if (filtered.includes(opt)) {
        const next = filtered.filter((p) => p !== opt);
        return next.length ? next : ['Everyone'];
      }
      return [...filtered, opt];
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!isAtLeast18(dob)) {
      showToast('Age must be 18 or older.', 'error');
      return;
    }
    if (photoUrls.length === 0) {
      showToast('Keep at least 1 profile photograph.', 'error');
      return;
    }

    setSaving(true);
    try {
      await api.updateMe({
        full_name: fullName.trim(),
        date_of_birth: dob,
        gender,
        university: university.trim(),
        course: course.trim(),
        academic_year: academicYear,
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
      await refreshMe();
      showToast('Profile updated!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUnblock = async (userId) => {
    try {
      await api.unblockUser(userId);
      setBlocks((prev) => prev.filter((b) => b.blocked_user_id !== userId));
      showToast('User unblocked.', 'info');
    } catch (err) {
      showToast(err.message || 'Could not unblock user.', 'error');
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await api.deleteMe();
      await signOut();
      showToast('Your account has been permanently deleted.', 'info');
      navigate('/login', { replace: true });
    } catch (err) {
      showToast(err.message || 'Failed to delete account.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const previewData = {
    ...(profile || {}),
    full_name: fullName,
    age: profile?.age || 18,
    gender,
    university,
    course,
    academic_year: academicYear,
    bio,
    interests,
    photo_urls: photoUrls
  };

  return (
    <AppShell
      headerRight={
        <button
          type="button"
          onClick={() => setShowPreview(true)}
          className="px-3 py-1.5 rounded-full bg-[#1C1C24] border border-white/10 text-xs font-semibold text-white flex items-center gap-1.5 hover:bg-white/10"
        >
          <Eye className="w-3.5 h-3.5 text-[#FF4D79]" /> Preview
        </button>
      }
    >
      <div className="p-4 space-y-5">
        <div className="rounded-3xl bg-[#1C1C24] border border-white/10 p-5 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-xl font-extrabold">Profile & Settings</h1>
              <p className="text-xs text-[#A1A1AA]">{authUser?.email}</p>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#A1A1AA] mb-2">
                Profile Photographs
              </label>
              <PhotoUploader
                photoUrls={photoUrls}
                photoPublicIds={photoPublicIds}
                onChange={(urls, ids) => {
                  setPhotoUrls(urls);
                  setPhotoPublicIds(ids);
                }}
              />
            </div>

            <div className="grid grid-cols-1 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#A1A1AA] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-[#101014] border border-white/10 text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#A1A1AA] mb-1">
                    Gender
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-2xl bg-[#101014] border border-white/10 text-sm text-white"
                  >
                    {GENDER_OPTIONS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#A1A1AA] mb-1">
                    Academic Year
                  </label>
                  <select
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-2xl bg-[#101014] border border-white/10 text-sm text-white"
                  >
                    {ACADEMIC_YEAR_OPTIONS.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A1A1AA] mb-1">
                  University (Self-declared)
                </label>
                <input
                  type="text"
                  required
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-[#101014] border border-white/10 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A1A1AA] mb-1">
                  Course / Department
                </label>
                <input
                  type="text"
                  required
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-[#101014] border border-white/10 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A1A1AA] mb-1">Bio</label>
                <textarea
                  rows={3}
                  maxLength={300}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-[#101014] border border-white/10 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A1A1AA] mb-1.5">
                  Interests ({interests.length}/10)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {INTEREST_SUGGESTIONS.map((tag) => {
                    const active = interests.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleInterest(tag)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium border inline-flex items-center gap-1 ${
                          active
                            ? 'border-[#FF4D79] bg-[#FF4D79]/20 text-white'
                            : 'border-white/10 bg-[#101014] text-[#A1A1AA]'
                        }`}
                      >
                        <Sparkles className="w-2.5 h-2.5 text-[#A855F7]" />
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
                    className="flex-1 px-3 py-2 rounded-xl bg-[#101014] border border-white/10 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={addCustomInterest}
                    className="px-3 py-2 rounded-xl bg-white/10 text-xs font-semibold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A1A1AA] mb-1.5">
                  Discovery Gender Preferences
                </label>
                <div className="flex flex-wrap gap-2">
                  {DISCOVERY_PREFERENCE_OPTIONS.map((opt) => {
                    const active = interestedIn.includes(opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => togglePreference(opt)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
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
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                      <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>Location</span>
                    </div>
                    <div className="text-[11px] text-[#A1A1AA] truncate">
                      {profile?.location_label || (profile?.latitude != null ? 'GPS coordinates saved' : 'Not shared yet')}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={locating}
                    onClick={async () => {
                      try {
                        const pos = await requestLocation();
                        await api.updateLocation(pos);
                        await refreshMe();
                        showToast('Location updated!', 'success');
                      } catch (err) {
                        showToast(err.message, 'error');
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-bold text-emerald-300 flex items-center gap-1.5 shrink-0"
                  >
                    {locating ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <LocateFixed className="w-3.5 h-3.5" />
                    )}
                    Update GPS
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] text-[#A1A1AA] mb-1">
                    Maximum Discovery Distance
                  </label>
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

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3.5 rounded-2xl gradient-primary text-white font-bold text-sm flex items-center justify-center gap-2 shadow-glow"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Changes
            </button>
          </form>
        </div>

        {/* Blocked Users */}
        {blocks.length > 0 && (
          <div className="rounded-3xl bg-[#1C1C24] border border-white/10 p-5">
            <div className="flex items-center gap-2 text-sm font-bold mb-3">
              <Ban className="w-4 h-4 text-rose-400" /> Blocked Users
            </div>
            <div className="space-y-2">
              {blocks.map((b) => (
                <div
                  key={b.blocked_user_id}
                  className="flex items-center justify-between p-3 rounded-2xl bg-[#101014] border border-white/5"
                >
                  <div>
                    <div className="text-sm font-semibold text-white">{b.full_name}</div>
                    <div className="text-xs text-[#A1A1AA]">{b.university}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUnblock(b.blocked_user_id)}
                    className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-white flex items-center gap-1"
                  >
                    <Unlock className="w-3.5 h-3.5" /> Unblock
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Account Actions */}
        <div className="rounded-3xl bg-[#1C1C24] border border-white/10 p-5 space-y-3">
          <button
            type="button"
            onClick={signOut}
            className="w-full py-3 rounded-2xl bg-white/5 hover:bg-white/10 text-sm font-semibold text-white flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" /> Log Out
          </button>

          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="w-full py-3 rounded-2xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-sm font-semibold text-rose-300 flex items-center justify-center gap-2"
          >
            <Trash2 className="w-4 h-4" /> Delete Account
          </button>

          <p className="text-[11px] text-center text-[#A1A1AA] leading-relaxed">
            {COPY.UNOFFICIAL_DISCLAIMER}
          </p>
        </div>
      </div>

      {showPreview && (
        <ProfilePreviewModal profile={previewData} onClose={() => setShowPreview(false)} />
      )}

      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-[380px] rounded-3xl bg-[#1C1C24] border border-white/10 p-6 shadow-card">
            <h3 className="text-lg font-extrabold text-white">Delete Account Permanently?</h3>
            <p className="mt-2 text-xs text-[#A1A1AA] leading-relaxed">
              This will permanently erase your profile, Cloudinary photographs, matches, swipes, messages, and Supabase login credentials. This cannot be undone.
            </p>
            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 py-3 rounded-2xl bg-white/5 text-sm font-semibold text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteAccount}
                className="flex-1 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-sm font-bold text-white flex items-center justify-center gap-2"
              >
                {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
                Delete Forever
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
};
