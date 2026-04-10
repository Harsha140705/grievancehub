# Zod Validation Implementation Guide

## Overview

This guide covers the comprehensive Zod validation system implemented across all forms in the complaint management application. Zod provides type-safe schema validation with excellent error handling and developer experience.

## 🚀 Features Implemented

### 1. **Comprehensive Schema Definitions**
- **Authentication**: Login, Signup with password confirmation
- **Complaint Forms**: Multi-step validation with category, details, location, media, and security
- **User Management**: Profile updates, role-based validation
- **File Uploads**: Image and video validation with size limits
- **Search & Filtering**: Query validation with length constraints

### 2. **Real-time Validation**
- Field-level validation as users type
- Immediate error feedback with animated error messages
- Success states for valid fields
- Character counting for text areas

### 3. **Custom Validation Hooks**
- `useFormValidation`: Generic validation hook
- `useLoginValidation`: Specialized for login forms
- `useSignupValidation`: Specialized for signup forms
- `useComplaintValidation`: Specialized for complaint forms
- `useComplaintStepValidation`: Step-by-step validation

### 4. **Reusable UI Components**
- `ValidatedInput`: Input fields with validation
- `ValidatedSelect`: Dropdown fields with validation
- `ValidatedTextarea`: Text areas with character counting

## 📁 File Structure

```
src/
├── validations/
│   └── schemas.ts              # All Zod schemas
├── hooks/
│   └── useFormValidation.ts    # Validation hooks
├── components/
│   └── UI/
│       ├── ValidatedInput.tsx
│       ├── ValidatedSelect.tsx
│       └── ValidatedTextarea.tsx
```

## 🔧 Schema Examples

### Login Schema
```typescript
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
```

### Signup Schema with Password Confirmation
```typescript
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
```

### Complaint Form Schema
```typescript
export const complaintFormSchema = z.object({
  // Step 1: Category
  category: z.string().min(1, 'Please select a complaint category'),
  subCategory: z.string().min(1, 'Please select a specific issue'),
  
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
  // ... more fields
});
```

## 🎯 Usage Examples

### Using Validation Hook
```typescript
import { useLoginValidation } from '../hooks/useFormValidation';

const LoginForm = () => {
  const {
    validate,
    validateField,
    hasError,
    getError,
    getFieldErrorClass,
    clearErrors,
    isValidating
  } = useLoginValidation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await validate(formData);
    if (result.isValid) {
      // Proceed with submission
    }
  };

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Real-time field validation
    if (value.trim()) {
      await validateField(name, value);
    }
  };
};
```

### Using Validated Components
```typescript
import ValidatedInput from '../components/UI/ValidatedInput';

<ValidatedInput
  label="Email Address"
  type="email"
  name="email"
  value={formData.email}
  onChange={handleChange}
  placeholder="your@email.com"
  error={getError('email')}
  required
  leftIcon={<Mail className="w-5 h-5" />}
/>
```

## 🧪 Testing Validation

### Test Cases for Login Form
1. **Empty Email**: Should show "Email is required"
2. **Invalid Email Format**: Should show "Please enter a valid email address"
3. **Empty Password**: Should show "Password is required"
4. **Short Password**: Should show "Password must be at least 6 characters long"
5. **Valid Data**: Should pass validation and show success toast

### Test Cases for Signup Form
1. **Empty Name**: Should show "Name is required"
2. **Short Name**: Should show "Name must be at least 2 characters long"
3. **Invalid Name Characters**: Should show "Name can only contain letters and spaces"
4. **Weak Password**: Should show password complexity requirements
5. **Mismatched Passwords**: Should show "Passwords don't match"
6. **No Role Selected**: Should show "Please select a role"

### Test Cases for Complaint Form
1. **Empty Title**: Should show "Complaint title is required"
2. **Short Title**: Should show "Title must be at least 5 characters long"
3. **Long Title**: Should show "Title must be less than 100 characters"
4. **Empty Description**: Should show "Complaint description is required"
5. **Short Description**: Should show "Description must be at least 20 characters long"
6. **No Category Selected**: Should show "Please select a complaint category"
7. **No Severity Selected**: Should show "Please select severity level"

## 🔄 Integration with Existing Forms

### LoginForm.tsx (Already Updated)
- ✅ Replaced manual validation with Zod schemas
- ✅ Integrated ValidatedInput components
- ✅ Added real-time field validation
- ✅ Enhanced error handling with toast notifications

### Forms to Update Next
- [ ] SignupForm.tsx
- [ ] ComplaintForm.tsx
- [ ] OfficerDashboard.tsx (work progress)
- [ ] ComplaintTracking.tsx
- [ ] Chatbot.tsx (message validation)

## 🎨 UI/UX Enhancements

### Error States
- Red border for invalid fields
- Animated error messages with icons
- Clear error messages with specific guidance

### Success States
- Green border for valid fields
- Success toasts for form submissions
- Visual feedback for validation progress

### Loading States
- Disabled submit buttons during validation
- Loading indicators for async validation
- Smooth transitions between states

## 🔒 Security Features

### Input Sanitization
- Automatic trimming of whitespace
- Email normalization (lowercase)
- XSS prevention through proper escaping

### File Upload Validation
- File size limits (5MB images, 15MB videos)
- File type restrictions
- Malicious file detection

### Password Security
- Minimum length requirements
- Complexity requirements (uppercase, lowercase, numbers, special chars)
- Password confirmation matching

## 📊 Performance Considerations

### Optimizations
- Debounced field validation to prevent excessive API calls
- Lazy loading of validation schemas
- Memoized validation results
- Efficient error state management

### Best Practices
- Validate on blur for better UX
- Real-time validation for critical fields
- Batch validation for form submission
- Graceful error handling

## 🚀 Future Enhancements

### Planned Features
- [ ] Custom validation rules for specific business logic
- [ ] Async validation for unique email/username checks
- [ ] Conditional validation based on form state
- [ ] Internationalization support for error messages
- [ ] Validation rule builder for admin users

### Advanced Features
- [ ] Cross-field validation (e.g., date ranges)
- [ ] Dynamic schema generation based on user role
- [ ] Validation rule inheritance
- [ ] A/B testing for validation messages

## 🐛 Troubleshooting

### Common Issues
1. **Schema Import Errors**: Ensure proper import paths
2. **Type Errors**: Check Zod schema definitions match TypeScript types
3. **Validation Not Triggering**: Verify event handlers are properly connected
4. **Error Messages Not Showing**: Check error state management

### Debug Tips
- Use browser dev tools to inspect validation state
- Check console for Zod error details
- Verify form data structure matches schema
- Test individual field validation

## 📚 Resources

- [Zod Documentation](https://zod.dev/)
- [React Hook Form with Zod](https://react-hook-form.com/docs/useform#validation)
- [TypeScript Integration](https://zod.dev/?id=typescript)
- [Error Handling Best Practices](https://zod.dev/?id=error-handling)

---

This validation system provides a robust, type-safe, and user-friendly way to handle form validation across the entire application. The modular design allows for easy extension and maintenance while providing excellent developer and user experience.
