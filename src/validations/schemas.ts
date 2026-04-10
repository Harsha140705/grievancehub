import { z } from 'zod';

// User Authentication Schemas
export const loginSchema = z.object({
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Please enter a valid email address')
    .toLowerCase()
    .trim(),
  password: z
    .string()
    .min(1, 'Password is required')
    .min(6, 'Password must be at least 6 characters long'),
});

export const signupSchema = z.object({
  name: z
    .string()
    .min(1, 'Name is required')
    .min(2, 'Name must be at least 2 characters long')
    .max(50, 'Name must be less than 50 characters')
    .regex(/^[a-zA-Z\s]+$/, 'Name can only contain letters and spaces')
    .trim(),
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Please enter a valid email address')
    .toLowerCase()
    .trim(),
  password: z
    .string()
    .min(1, 'Password is required')
    .min(8, 'Password must be at least 8 characters long')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
      'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'
    ),
  confirmPassword: z
    .string()
    .min(1, 'Please confirm your password'),
  role: z.enum(['citizen', 'officer', 'admin'], {
    required_error: 'Please select a role',
  }),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

// Complaint Form Schemas
export const complaintCategorySchema = z.object({
  category: z
    .string()
    .min(1, 'Please select a complaint category'),
  subCategory: z
    .string()
    .min(1, 'Please select a specific issue'),
});

export const complaintDetailsSchema = z.object({
  title: z
    .string()
    .min(1, 'Complaint title is required')
    .min(5, 'Title must be at least 5 characters long')
    .max(100, 'Title must be less than 100 characters')
    .trim(),
  description: z
    .string()
    .min(1, 'Complaint description is required')
    .min(20, 'Description must be at least 20 characters long')
    .max(1000, 'Description must be less than 1000 characters')
    .trim(),
  severity: z.enum(['minor', 'moderate', 'major', 'critical'], {
    required_error: 'Please select severity level',
  }),
  affectedArea: z
    .string()
    .min(1, 'Please select affected area'),
  timeOfOccurrence: z
    .string()
    .min(1, 'Please select time of occurrence'),
  frequency: z.enum(['one-time', 'occasional', 'frequent', 'continuous'], {
    required_error: 'Please select frequency',
  }),
  urgency: z.enum(['Low', 'Medium', 'High', 'Emergency'], {
    required_error: 'Please select urgency level',
  }),
});

export const complaintLocationSchema = z.object({
  location: z.object({
    address: z
      .string()
      .min(1, 'Location address is required')
      .min(5, 'Address must be at least 5 characters long')
      .max(200, 'Address must be less than 200 characters')
      .trim(),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    area: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
  }),
});

export const complaintMediaSchema = z.object({
  media: z.array(z.object({
    url: z.string().url('Invalid media URL'),
    publicId: z.string().optional(),
    type: z.enum(['image', 'video']),
    size: z.number().positive(),
  })).max(5, 'Maximum 5 media files allowed'),
});

export const complaintSecuritySchema = z.object({
  captchaToken: z
    .string()
    .min(1, 'Please complete the captcha verification'),
});

// Complete Complaint Schema
export const complaintFormSchema = z.object({
  // Step 1: Category
  category: z
    .string()
    .min(1, 'Please select a complaint category'),
  subCategory: z
    .string()
    .min(1, 'Please select a specific issue'),
  
  // Step 2: Details
  title: z
    .string()
    .min(1, 'Complaint title is required')
    .min(5, 'Title must be at least 5 characters long')
    .max(100, 'Title must be less than 100 characters')
    .trim(),
  description: z
    .string()
    .min(1, 'Complaint description is required')
    .min(20, 'Description must be at least 20 characters long')
    .max(1000, 'Description must be less than 1000 characters')
    .trim(),
  severity: z.enum(['minor', 'moderate', 'major', 'critical'], {
    required_error: 'Please select severity level',
  }),
  affectedArea: z
    .string()
    .min(1, 'Please select affected area'),
  timeOfOccurrence: z
    .string()
    .min(1, 'Please select time of occurrence'),
  frequency: z.enum(['one-time', 'occasional', 'frequent', 'continuous'], {
    required_error: 'Please select frequency',
  }),
  urgency: z.enum(['Low', 'Medium', 'High', 'Emergency'], {
    required_error: 'Please select urgency level',
  }),
  
  // Step 3: Evidence (Optional)
  media: z.array(z.object({
    url: z.string().url('Invalid media URL'),
    publicId: z.string().optional(),
    type: z.enum(['image', 'video']),
    size: z.number().positive(),
  })).max(5, 'Maximum 5 media files allowed').optional(),
  
  // Step 4: Security
  captchaToken: z
    .string()
    .min(1, 'Please complete the captcha verification'),
  
  // Step 5: Location
  location: z.object({
    address: z
      .string()
      .min(1, 'Location address is required')
      .min(5, 'Address must be at least 5 characters long')
      .max(200, 'Address must be less than 200 characters')
      .trim(),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    area: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
  }),
});

// Officer Work Progress Schema
export const workProgressSchema = z.object({
  workProgress: z
    .string()
    .min(1, 'Work progress is required')
    .min(10, 'Work progress must be at least 10 characters long')
    .max(500, 'Work progress must be less than 500 characters')
    .trim(),
});

// Complaint Tracking Schema
export const complaintTrackingSchema = z.object({
  complaintId: z
    .string()
    .min(1, 'Complaint ID is required')
    .regex(/^[A-Z0-9]{8,}$/, 'Invalid complaint ID format'),
});

// Chatbot Message Schema
export const chatbotMessageSchema = z.object({
  message: z
    .string()
    .min(1, 'Message is required')
    .min(2, 'Message must be at least 2 characters long')
    .max(500, 'Message must be less than 500 characters')
    .trim(),
});

// User Profile Schema
export const userProfileSchema = z.object({
  name: z
    .string()
    .min(1, 'Name is required')
    .min(2, 'Name must be at least 2 characters long')
    .max(50, 'Name must be less than 50 characters')
    .regex(/^[a-zA-Z\s]+$/, 'Name can only contain letters and spaces')
    .trim(),
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Please enter a valid email address')
    .toLowerCase()
    .trim(),
  phone: z
    .string()
    .regex(/^\+?[\d\s\-\(\)]{10,}$/, 'Please enter a valid phone number')
    .optional(),
  address: z
    .string()
    .min(5, 'Address must be at least 5 characters long')
    .max(200, 'Address must be less than 200 characters')
    .optional(),
});

// Search and Filter Schemas
export const complaintSearchSchema = z.object({
  query: z
    .string()
    .min(1, 'Search query is required')
    .min(2, 'Search query must be at least 2 characters long')
    .max(100, 'Search query must be less than 100 characters')
    .trim(),
  category: z.string().optional(),
  status: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
});

// File Upload Schema
export const fileUploadSchema = z.object({
  file: z
    .instanceof(File)
    .refine((file) => file.size <= 5 * 1024 * 1024, 'File size must be less than 5MB')
    .refine(
      (file) => ['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type),
      'Only JPEG, PNG, GIF, and WebP images are allowed'
    ),
});

export const videoUploadSchema = z.object({
  file: z
    .instanceof(File)
    .refine((file) => file.size <= 15 * 1024 * 1024, 'File size must be less than 15MB')
    .refine(
      (file) => ['video/mp4', 'video/avi', 'video/mov', 'video/wmv'].includes(file.type),
      'Only MP4, AVI, MOV, and WMV videos are allowed'
    ),
});

// Form Step Validation Schemas
export const stepValidationSchemas = {
  1: complaintCategorySchema,
  2: complaintDetailsSchema,
  3: z.object({}), // Media is optional
  4: complaintSecuritySchema,
  5: complaintLocationSchema,
};

// Type exports
export type LoginFormData = z.infer<typeof loginSchema>;
export type SignupFormData = z.infer<typeof signupSchema>;
export type ComplaintFormData = z.infer<typeof complaintFormSchema>;
export type WorkProgressData = z.infer<typeof workProgressSchema>;
export type ComplaintTrackingData = z.infer<typeof complaintTrackingSchema>;
export type ChatbotMessageData = z.infer<typeof chatbotMessageSchema>;
export type UserProfileData = z.infer<typeof userProfileSchema>;
export type ComplaintSearchData = z.infer<typeof complaintSearchSchema>;
export type FileUploadData = z.infer<typeof fileUploadSchema>;
export type VideoUploadData = z.infer<typeof videoUploadSchema>;
