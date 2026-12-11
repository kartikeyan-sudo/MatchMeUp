const { getCloudinary } = require('../config/cloudinary');
const env = require('../config/env');

const getUserFolder = (userId) => `matchme-up/users/${userId}`;

const generateSignedUploadParams = (userId) => {
  const cloudinary = getCloudinary();
  const timestamp = Math.round(Date.now() / 1000);
  const folder = getUserFolder(userId);

  const paramsToSign = {
    timestamp,
    folder
  };

  const signature = cloudinary.utils.api_sign_request(
    paramsToSign,
    env.cloudinaryApiSecret
  );

  return {
    signature,
    timestamp,
    folder,
    cloudName: env.cloudinaryCloudName,
    apiKey: env.cloudinaryApiKey
  };
};

const uploadBufferSigned = (fileBuffer, userId) => {
  const cloudinary = getCloudinary();
  const folder = getUserFolder(userId);

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [
          { width: 1200, height: 1500, crop: 'limit', quality: 'auto:good', fetch_format: 'auto' }
        ]
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        return resolve({
          url: result.secure_url,
          public_id: result.public_id,
          width: result.width,
          height: result.height
        });
      }
    );

    uploadStream.end(fileBuffer);
  });
};

const deleteCloudinaryImage = async (publicId) => {
  if (!publicId) return null;
  const cloudinary = getCloudinary();
  const result = await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  return result;
};

const deleteManyCloudinaryImages = async (publicIds = []) => {
  const validIds = (publicIds || []).filter(Boolean);
  if (validIds.length === 0) return [];
  const results = await Promise.allSettled(
    validIds.map((id) => deleteCloudinaryImage(id))
  );
  return results;
};

module.exports = {
  getUserFolder,
  generateSignedUploadParams,
  uploadBufferSigned,
  deleteCloudinaryImage,
  deleteManyCloudinaryImages
};
