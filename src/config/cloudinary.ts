export const CLOUDINARY_CONFIG = {
  cloud_name: 'your-cloud-name', // You need to provide your cloud name
  api_key: '882295628834881',
  api_secret: 'NWbFJPvLTzB35j9wEig47qC-P4U',
  upload_preset: 'ml_default' // You need to create an upload preset
};

// File size limits
export const FILE_LIMITS = {
  image: 5 * 1024 * 1024, // 5MB
  video: 15 * 1024 * 1024 // 15MB
};

// Allowed file types
export const ALLOWED_FILE_TYPES = {
  images: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'],
  videos: ['video/mp4', 'video/avi', 'video/mov', 'video/wmv', 'video/flv', 'video/webm']
};
