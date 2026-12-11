const cloudinaryService = require('../services/cloudinary.service');
const databaseService = require('../services/database.service');
const { AppError } = require('../utils/errors');

const getSignature = async (req, res, next) => {
  try {
    const signedParams = cloudinaryService.generateSignedUploadParams(req.user.id);
    return res.json({ success: true, data: signedParams });
  } catch (err) {
    return next(err);
  }
};

const uploadImage = async (req, res, next) => {
  try {
    if (!req.file || !req.file.buffer) {
      return next(new AppError('Please attach an image file under field "image".', 400, 'MISSING_FILE'));
    }

    const uploaded = await cloudinaryService.uploadBufferSigned(req.file.buffer, req.user.id);

    // Optional photo replacement flow
    const replacePublicId = req.body.replace_public_id ? String(req.body.replace_public_id).trim() : '';
    if (replacePublicId) {
      const userPrefix = `${cloudinaryService.getUserFolder(req.user.id)}/`;
      if (replacePublicId.startsWith(userPrefix)) {
        await cloudinaryService.deleteCloudinaryImage(replacePublicId).catch(() => null);
      }
    }

    return res.status(201).json({ success: true, data: uploaded });
  } catch (err) {
    return next(err);
  }
};

const removeImageForUser = async (userId, rawPublicId) => {
  const publicId = decodeURIComponent(String(rawPublicId || '').trim());
  if (!publicId) {
    throw new AppError('publicId is required.', 400, 'VALIDATION_ERROR');
  }

  const profile = await databaseService.getUserWithProfile(userId);
  const ownedIds = profile?.photo_public_ids || [];
  const expectedPrefix = `${cloudinaryService.getUserFolder(userId)}/`;

  if (!publicId.startsWith(expectedPrefix) && !ownedIds.includes(publicId)) {
    throw new AppError('You do not have permission to delete this image.', 403, 'FORBIDDEN');
  }

  await cloudinaryService.deleteCloudinaryImage(publicId);

  if (profile && ownedIds.includes(publicId)) {
    const idx = ownedIds.indexOf(publicId);
    const nextPublicIds = ownedIds.filter((_, i) => i !== idx);
    const nextUrls = (profile.photo_urls || []).filter((_, i) => i !== idx);

    await databaseService.upsertProfile({
      user_id: userId,
      photo_urls: nextUrls,
      photo_public_ids: nextPublicIds
    });
  }

  return { deletedPublicId: publicId };
};

const deleteImageByParam = async (req, res, next) => {
  try {
    const publicId = req.params.publicId || req.query.publicId;
    const result = await removeImageForUser(req.user.id, publicId);
    return res.json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

const deleteImageByBody = async (req, res, next) => {
  try {
    const result = await removeImageForUser(req.user.id, req.body.publicId || req.body.public_id);
    return res.json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getSignature,
  uploadImage,
  deleteImageByParam,
  deleteImageByBody
};
