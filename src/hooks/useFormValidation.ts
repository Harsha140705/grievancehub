import { useState, useCallback } from 'react';
import { z, ZodSchema, ZodError } from 'zod';
import toast from 'react-hot-toast';
import { 
  loginSchema, 
  signupSchema, 
  complaintFormSchema, 
  stepValidationSchemas 
} from '../validations/schemas';

interface ValidationResult<T> {
  isValid: boolean;
  errors: Record<string, string>;
  data?: T;
}

interface UseFormValidationOptions {
  showToast?: boolean;
  toastMessage?: string;
}

export function useFormValidation<T>(
  schema: ZodSchema<T>,
  options: UseFormValidationOptions = {}
) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isValidating, setIsValidating] = useState(false);

  const validate = useCallback(
    async (data: unknown): Promise<ValidationResult<T>> => {
      setIsValidating(true);
      setErrors({});

      try {
        const validatedData = await schema.parseAsync(data);
        
        if (options.showToast && options.toastMessage) {
          toast.success(options.toastMessage);
        }

        return {
          isValid: true,
          errors: {},
          data: validatedData,
        };
      } catch (error) {
        if (error instanceof ZodError) {
          const fieldErrors: Record<string, string> = {};
          
          error.errors.forEach((err) => {
            const field = err.path.join('.');
            fieldErrors[field] = err.message;
          });

          setErrors(fieldErrors);

          if (options.showToast) {
            const firstError = Object.values(fieldErrors)[0];
            if (firstError) {
              toast.error(firstError);
            }
          }

          return {
            isValid: false,
            errors: fieldErrors,
          };
        }

        // Handle unexpected errors
        const errorMessage = error instanceof Error ? error.message : 'Validation failed';
        toast.error(errorMessage);

        return {
          isValid: false,
          errors: { general: errorMessage },
        };
      } finally {
        setIsValidating(false);
      }
    },
    [schema, options.showToast, options.toastMessage]
  );

  const validateField = useCallback(
    async (fieldName: string, value: unknown): Promise<boolean> => {
      try {
        // Create a partial schema for the specific field
        const fieldSchema = z.object({
          [fieldName]: schema.shape[fieldName as keyof typeof schema.shape],
        });

        await fieldSchema.parseAsync({ [fieldName]: value });
        
        // Clear field error if validation passes
        setErrors(prev => {
          const newErrors = { ...prev };
          delete newErrors[fieldName];
          return newErrors;
        });

        return true;
      } catch (error) {
        if (error instanceof ZodError) {
          const fieldError = error.errors.find(err => 
            err.path.includes(fieldName)
          );
          
          if (fieldError) {
            setErrors(prev => ({
              ...prev,
              [fieldName]: fieldError.message,
            }));
          }
        }
        return false;
      }
    },
    [schema]
  );

  const clearErrors = useCallback(() => {
    setErrors({});
  }, []);

  const clearFieldError = useCallback((fieldName: string) => {
    setErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[fieldName];
      return newErrors;
    });
  }, []);

  const hasError = useCallback((fieldName: string): boolean => {
    return !!errors[fieldName];
  }, [errors]);

  const getError = useCallback((fieldName: string): string | undefined => {
    return errors[fieldName];
  }, [errors]);

  const getFieldErrorClass = useCallback((fieldName: string): string => {
    return hasError(fieldName) 
      ? 'border-red-500 focus:border-red-500 focus:ring-red-500' 
      : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500';
  }, [hasError]);

  return {
    validate,
    validateField,
    clearErrors,
    clearFieldError,
    hasError,
    getError,
    getFieldErrorClass,
    errors,
    isValidating,
  };
}

// Specialized hooks for common form types
export function useLoginValidation() {
  return useFormValidation(loginSchema, {
    showToast: true,
    toastMessage: 'Login successful!',
  });
}

export function useSignupValidation() {
  return useFormValidation(signupSchema, {
    showToast: true,
    toastMessage: 'Account created successfully!',
  });
}

export function useComplaintValidation() {
  return useFormValidation(complaintFormSchema, {
    showToast: true,
    toastMessage: 'Complaint submitted successfully!',
  });
}

export function useComplaintStepValidation(step: number) {
  const schema = stepValidationSchemas[step as keyof typeof stepValidationSchemas];
  
  return useFormValidation(schema, {
    showToast: false, // Don't show toast for step validation
  });
}
