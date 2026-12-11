const axios = require('axios');
const databaseService = require('../services/database.service');
const cloudinaryService = require('../services/cloudinary.service');
const { getSupabaseAdminClient } = require('../config/supabase');
const { calculateAge } = require('../utils/date');
const { AppError } = require('../utils/errors');

const validateUserPayload = (body) => {
  const {
    full_name,
    date_of_birth,
    gender,
    university,
    course,
    academic_year
  } = body;

  if (!full_name || !String(full_name).trim()) {
    throw new AppError('Full name is required.', 400, 'VALIDATION_ERROR');
  }
  if (!date_of_birth) {
    throw new AppError('Date of birth is required.', 400, 'VALIDATION_ERROR');
  }
  const age = calculateAge(date_of_birth);
  if (age === null) {
    throw new AppError('Invalid date of birth format.', 400, 'VALIDATION_ERROR');
  }
  if (age < 18) {
    throw new AppError('You must be at least 18 years old to register.', 400, 'AGE_RESTRICTION');
  }
  if (!gender || !String(gender).trim()) {
    throw new AppError('Gender is required.', 400, 'VALIDATION_ERROR');
  }
  if (!university || !String(university).trim()) {
    throw new AppError('University name is required.', 400, 'VALIDATION_ERROR');
  }
  if (!course || !String(course).trim()) {
    throw new AppError('Course or department is required.', 400, 'VALIDATION_ERROR');
  }
  if (!academic_year || !String(academic_year).trim()) {
    throw new AppError('Academic year is required.', 400, 'VALIDATION_ERROR');
  }

  return {
    full_name: String(full_name).trim().slice(0, 100),
    date_of_birth: String(date_of_birth).slice(0, 10),
    gender: String(gender).trim().slice(0, 40),
    university: String(university).trim().slice(0, 150),
    course: String(course).trim().slice(0, 120),
    academic_year: String(academic_year).trim().slice(0, 50)
  };
};

const createUser = async (req, res, next) => {
  try {
    const clean = validateUserPayload(req.body);
    const hasCoords =
      req.body.latitude !== undefined &&
      req.body.longitude !== undefined &&
      req.body.latitude !== null &&
      req.body.longitude !== null;
    const user = await databaseService.upsertUser({
      user_id: req.user.id,
      ...clean,
      ...(hasCoords
        ? {
            latitude: Number(req.body.latitude),
            longitude: Number(req.body.longitude),
            location_label: req.body.location_label ? String(req.body.location_label).trim().slice(0, 120) : ''
          }
        : {}),
      profile_completed: Boolean(req.body.profile_completed)
    });
    return res.status(201).json({ success: true, data: user });
  } catch (err) {
    return next(err);
  }
};

const getMe = async (req, res, next) => {
  try {
    const [profile, dailyLikes] = await Promise.all([
      databaseService.getUserWithProfile(req.user.id),
      databaseService.getDailyLikes(req.user.id)
    ]);

    return res.json({
      success: true,
      data: {
        user: profile,
        needsOnboarding: !profile || !profile.profile_completed,
        dailyLikes,
        auth: {
          id: req.user.id,
          email: req.user.email,
          emailVerified: req.user.emailVerified,
          isAdmin: req.user.isAdmin
        }
      }
    });
  } catch (err) {
    return next(err);
  }
};

const updateMe = async (req, res, next) => {
  try {
    const existing = await databaseService.getUserWithProfile(req.user.id);
    const mergedUserInput = {
      full_name: req.body.full_name ?? existing?.full_name,
      date_of_birth: req.body.date_of_birth ?? existing?.date_of_birth,
      gender: req.body.gender ?? existing?.gender,
      university: req.body.university ?? existing?.university,
      course: req.body.course ?? existing?.course,
      academic_year: req.body.academic_year ?? existing?.academic_year
    };

    const clean = validateUserPayload(mergedUserInput);
    await databaseService.upsertUser({
      user_id: req.user.id,
      ...clean,
      profile_completed: req.body.profile_completed !== undefined
        ? Boolean(req.body.profile_completed)
        : existing?.profile_completed
    });

    const hasProfileUpdates =
      req.body.bio !== undefined ||
      req.body.interests !== undefined ||
      req.body.preferences !== undefined ||
      req.body.photo_urls !== undefined ||
      req.body.photo_public_ids !== undefined;

    let finalProfile;
    if (hasProfileUpdates) {
      finalProfile = await databaseService.upsertProfile({
        user_id: req.user.id,
        bio: req.body.bio,
        interests: req.body.interests,
        preferences: req.body.preferences,
        photo_urls: req.body.photo_urls,
        photo_public_ids: req.body.photo_public_ids,
        profile_completed: req.body.profile_completed
      });
    } else {
      finalProfile = await databaseService.getUserWithProfile(req.user.id);
    }

    return res.json({ success: true, data: finalProfile });
  } catch (err) {
    return next(err);
  }
};

const resolveCityLabel = async (lat, lng) => {
  try {
    const resp = await axios.get('https://nominatim.openstreetmap.org/reverse', {
      params: { format: 'jsonv2', lat, lon: lng, zoom: 12 },
      headers: { 'User-Agent': 'MatchMe-Up/1.0' },
      timeout: 2000
    });
    const addr = resp.data?.address || {};
    const area = addr.suburb || addr.neighbourhood || addr.city_district || '';
    const city = addr.city || addr.town || addr.village || addr.state_district || addr.state || '';
    return [area, city].filter(Boolean).slice(0, 2).join(', ');
  } catch (_err) {
    return '';
  }
};

const updateMyLocation = async (req, res, next) => {
  try {
    const lat = Number(req.body.latitude);
    const lng = Number(req.body.longitude);

    if (
      req.body.latitude === undefined ||
      req.body.longitude === undefined ||
      Number.isNaN(lat) ||
      Number.isNaN(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return next(
        new AppError('Valid latitude (-90..90) and longitude (-180..180) are required.', 400, 'INVALID_LOCATION')
      );
    }

    let locationLabel = req.body.location_label ? String(req.body.location_label).trim().slice(0, 120) : '';
    if (!locationLabel) {
      locationLabel = await resolveCityLabel(lat, lng);
    }

    const updated = await databaseService.updateUserLocation({
      userId: req.user.id,
      latitude: lat,
      longitude: lng,
      locationLabel
    });

    return res.json({ success: true, data: updated });
  } catch (err) {
    return next(err);
  }
};

const deleteMe = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const existing = await databaseService.getUserWithProfile(userId);

    // 1. Delete associated Cloudinary images
    if (existing?.photo_public_ids?.length) {
      await cloudinaryService.deleteManyCloudinaryImages(existing.photo_public_ids);
    }

    // 2. Delete all user records from Google Sheets via Apps Script
    await databaseService.deleteUserAccount(userId);

    // 3. Delete Supabase Auth user
    const supabaseAdmin = getSupabaseAdminClient();
    const { error: deleteAuthErr } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (deleteAuthErr) {
      throw new AppError(
        `Profile records deleted, but auth deletion failed: ${deleteAuthErr.message}`,
        500,
        'AUTH_DELETE_FAILED'
      );
    }

    return res.json({
      success: true,
      data: { message: 'Your account and all associated data have been permanently deleted.' }
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  createUser,
  getMe,
  updateMe,
  updateMyLocation,
  deleteMe
};
