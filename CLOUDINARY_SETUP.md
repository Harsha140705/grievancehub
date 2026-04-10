# Cloudinary Setup Guide

## Prerequisites
1. Create a Cloudinary account at https://cloudinary.com/
2. Get your cloud name from your dashboard

## Configuration Steps

### 1. Update Cloud Name
In `src/config/cloudinary.ts`, replace `'your-cloud-name'` with your actual cloud name:

```typescript
export const CLOUDINARY_CONFIG = {
  cloud_name: 'your-actual-cloud-name', // Replace with your cloud name
  api_key: '882295628834881',
  api_secret: 'NWbFJPvLTzB35j9wEig47qC-P4U',
  upload_preset: 'ml_default'
};
```

### 2. Create Upload Preset
1. Go to your Cloudinary Dashboard
2. Navigate to Settings > Upload
3. Scroll down to "Upload presets"
4. Click "Add upload preset"
5. Set the following:
   - **Preset name**: `ml_default`
   - **Signing Mode**: `Unsigned`
   - **Folder**: `complaints` (optional)
6. Save the preset

### 3. Configure CORS (if needed)
If you encounter CORS issues, add your domain to the allowed origins in Cloudinary settings.

## Features Implemented

### File Upload Restrictions
- **Images**: Max 5MB (JPEG, PNG, GIF, WebP)
- **Videos**: Max 15MB (MP4, AVI, MOV, WMV, FLV, WebM)

### Security Features
- File type validation
- File size validation
- Secure upload to Cloudinary
- Automatic file optimization

### User Experience
- Drag & drop file upload
- Progress indicators
- File preview (images and video thumbnails)
- File removal capability
- Upload status notifications

## Usage

The Cloudinary integration is now ready to use in the complaint form. Users can:

1. Upload multiple images and videos
2. See file previews
3. Remove files before submission
4. Get real-time validation feedback

## Troubleshooting

### Common Issues:
1. **"Upload failed"**: Check your cloud name and upload preset
2. **CORS errors**: Add your domain to Cloudinary CORS settings
3. **File size errors**: Ensure files are within the specified limits
4. **File type errors**: Only supported formats are allowed

### Testing:
1. Try uploading a small image (< 1MB) first
2. Test with different file formats
3. Verify upload limits work correctly
