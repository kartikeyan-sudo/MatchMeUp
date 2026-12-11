const databaseService = require('../services/database.service');
const { AppError } = require('../utils/errors');

const getDiscover = async (req, res, next) => {
  try {
    const me = await databaseService.getUserWithProfile(req.user.id);
    if (!me || !me.profile_completed) {
      return next(
        new AppError(
          'Please complete your student profile before entering Discover.',
          403,
          'PROFILE_INCOMPLETE'
        )
      );
    }

    const limit = Math.min(Math.max(parseInt(req.query.limit || '25', 10) || 25, 1), 50);
    const maxDistanceKm = req.query.maxDistanceKm !== undefined
      ? Math.max(0, parseInt(req.query.maxDistanceKm, 10) || 0)
      : undefined;

    const [profiles, dailyLikes] = await Promise.all([
      databaseService.getDiscoverProfiles(req.user.id, limit, maxDistanceKm),
      databaseService.getDailyLikes(req.user.id)
    ]);

    return res.json({
      success: true,
      data: {
        profiles,
        dailyLikes
      }
    });
  } catch (err) {
    return next(err);
  }
};

const getProfileById = async (req, res, next) => {
  try {
    const targetId = req.params.id;
    const profile = await databaseService.getUserWithProfile(targetId);
    if (!profile) {
      return next(new AppError('Profile not found.', 404, 'PROFILE_NOT_FOUND'));
    }

    if (targetId === req.user.id) {
      return res.json({ success: true, data: profile });
    }

    const blocks = await databaseService.getMyBlocks(req.user.id);
    const isBlockedByMe = blocks.some((b) => b.blocked_user_id === targetId);
    if (isBlockedByMe) {
      return next(new AppError('This profile is unavailable.', 403, 'BLOCKED_USER'));
    }

    if (!profile.profile_completed) {
      return next(new AppError('Profile not found.', 404, 'PROFILE_NOT_FOUND'));
    }

    const publicProfile = {
      user_id: profile.user_id,
      full_name: profile.full_name,
      age: profile.age,
      gender: profile.gender,
      university: profile.university,
      course: profile.course,
      academic_year: profile.academic_year,
      bio: profile.bio,
      interests: profile.interests,
      photo_urls: profile.photo_urls
    };

    return res.json({ success: true, data: publicProfile });
  } catch (err) {
    return next(err);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    if (req.params.id !== req.user.id) {
      return next(new AppError('You can only update your own profile.', 403, 'FORBIDDEN'));
    }

    const { bio, interests, preferences, photo_urls, photo_public_ids, profile_completed } = req.body;

    if (bio !== undefined && String(bio).trim().length > 500) {
      return next(new AppError('Bio cannot exceed 500 characters.', 400, 'VALIDATION_ERROR'));
    }

    if (interests !== undefined && !Array.isArray(interests)) {
      return next(new AppError('Interests must be an array of strings.', 400, 'VALIDATION_ERROR'));
    }

    if (photo_urls !== undefined) {
      if (!Array.isArray(photo_urls)) {
        return next(new AppError('photo_urls must be an array.', 400, 'VALIDATION_ERROR'));
      }
      if (photo_urls.length > 6) {
        return next(new AppError('You can upload at most 6 photographs.', 400, 'VALIDATION_ERROR'));
      }
    }

    if (photo_public_ids !== undefined && !Array.isArray(photo_public_ids)) {
      return next(new AppError('photo_public_ids must be an array.', 400, 'VALIDATION_ERROR'));
    }

    const cleanInterests = Array.isArray(interests)
      ? interests.map((item) => String(item).trim()).filter(Boolean).slice(0, 12)
      : undefined;

    const cleanPreferences = preferences && typeof preferences === 'object'
      ? {
          interestedIn: Array.isArray(preferences.interestedIn) && preferences.interestedIn.length > 0
            ? preferences.interestedIn.map((p) => String(p).trim())
            : ['Everyone'],
          minAge: Math.max(18, parseInt(preferences.minAge || '18', 10) || 18),
          maxAge: Math.min(99, parseInt(preferences.maxAge || '35', 10) || 35),
          maxDistanceKm: preferences.maxDistanceKm !== undefined
            ? Math.max(0, parseInt(preferences.maxDistanceKm, 10) || 0)
            : 50
        }
      : undefined;

    const updated = await databaseService.upsertProfile({
      user_id: req.user.id,
      bio: bio !== undefined ? String(bio).trim() : undefined,
      interests: cleanInterests,
      preferences: cleanPreferences,
      photo_urls,
      photo_public_ids,
      profile_completed
    });

    return res.json({ success: true, data: updated });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getDiscover,
  getProfileById,
  updateProfile
};
