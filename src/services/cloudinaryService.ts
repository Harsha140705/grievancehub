import { CLOUDINARY_CONFIG, FILE_LIMITS, ALLOWED_FILE_TYPES } from '../config/cloudinary';

export interface UploadResult {
  url: string;
  public_id: string;
  format: string;
  size: number;
  duration?: number; // For videos
  type: 'image' | 'video';
}

export interface UploadOptions {
  folder?: string;
  resource_type?: 'image' | 'video' | 'auto';
}

class CloudinaryService {
  // File size limits in bytes
  private readonly IMAGE_SIZE_LIMIT = FILE_LIMITS.image;
  private readonly VIDEO_SIZE_LIMIT = FILE_LIMITS.video;

  // Allowed file types
  private readonly ALLOWED_IMAGE_TYPES = ALLOWED_FILE_TYPES.images;
  private readonly ALLOWED_VIDEO_TYPES = ALLOWED_FILE_TYPES.videos;

  // Cloudinary configuration
  private readonly CLOUD_NAME = CLOUDINARY_CONFIG.cloud_name;
  private readonly UPLOAD_PRESET = CLOUDINARY_CONFIG.upload_preset;

  /**
   * Validate file before upload
   */
  private validateFile(file: File): { isValid: boolean; error?: string } {
    // Check file size
    if (this.ALLOWED_IMAGE_TYPES.includes(file.type)) {
      if (file.size > this.IMAGE_SIZE_LIMIT) {
        return { isValid: false, error: 'Image file size must be less than 5MB' };
      }
    } else if (this.ALLOWED_VIDEO_TYPES.includes(file.type)) {
      if (file.size > this.VIDEO_SIZE_LIMIT) {
        return { isValid: false, error: 'Video file size must be less than 15MB' };
      }
    } else {
      return { isValid: false, error: 'Unsupported file type. Please upload images (JPEG, PNG, GIF, WebP) or videos (MP4, AVI, MOV, WMV, FLV, WebM)' };
    }

    return { isValid: true };
  }

  /**
   * Upload file to Cloudinary using unsigned upload
   */
  async uploadFile(file: File, options: UploadOptions = {}): Promise<UploadResult> {
    // Validate file
    const validation = this.validateFile(file);
    if (!validation.isValid) {
      throw new Error(validation.error);
    }

    // Determine resource type
    const resourceType = options.resource_type || 
      (this.ALLOWED_IMAGE_TYPES.includes(file.type) ? 'image' : 'video');

    // Create form data
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', this.UPLOAD_PRESET);
    formData.append('folder', options.folder || 'complaints');
    formData.append('resource_type', resourceType);

    // Add transformations for optimization
    if (resourceType === 'image') {
      formData.append('transformation', 'f_auto,q_auto,w_800');
    } else if (resourceType === 'video') {
      formData.append('transformation', 'f_auto,q_auto,w_800');
    }

    try {
      const response = await fetch(`https://api.cloudinary.com/v1_1/${this.CLOUD_NAME}/${resourceType}/upload`, {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'Upload failed');
      }

      const result = await response.json();
      
      return {
        url: result.secure_url,
        public_id: result.public_id,
        format: result.format,
        size: result.bytes,
        duration: result.duration, // For videos
        type: resourceType
      };
    } catch (error) {
      console.error('Cloudinary upload error:', error);
      throw new Error('Failed to upload file. Please try again.');
    }
  }

  /**
   * Upload multiple files
   */
  async uploadMultipleFiles(files: File[], options: UploadOptions = {}): Promise<UploadResult[]> {
    const uploadPromises = files.map(file => this.uploadFile(file, options));
    return Promise.all(uploadPromises);
  }

  /**
   * Get file info
   */
  getFileInfo(file: File): {
    type: 'image' | 'video';
    size: string;
    isValid: boolean;
    error?: string;
  } {
    const validation = this.validateFile(file);
    const type = this.ALLOWED_IMAGE_TYPES.includes(file.type) ? 'image' : 'video';
    const size = this.formatFileSize(file.size);

    return {
      type,
      size,
      isValid: validation.isValid,
      error: validation.error
    };
  }

  /**
   * Format file size for display
   */
  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Get allowed file types for display
   */
  getAllowedFileTypes(): {
    images: string[];
    videos: string[];
  } {
    return {
      images: this.ALLOWED_IMAGE_TYPES.map(type => type.split('/')[1].toUpperCase()),
      videos: this.ALLOWED_VIDEO_TYPES.map(type => type.split('/')[1].toUpperCase())
    };
  }

  /**
   * Get file size limits for display
   */
  getFileSizeLimits(): {
    image: string;
    video: string;
  } {
    return {
      image: this.formatFileSize(this.IMAGE_SIZE_LIMIT),
      video: this.formatFileSize(this.VIDEO_SIZE_LIMIT)
    };
  }
}

export const cloudinaryService = new CloudinaryService();
export default cloudinaryService;
