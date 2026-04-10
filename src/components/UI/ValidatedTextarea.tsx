import React, { forwardRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle } from 'lucide-react';

interface ValidatedTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
  variant?: 'default' | 'error' | 'success';
  showCharacterCount?: boolean;
  maxLength?: number;
}

const ValidatedTextarea = forwardRef<HTMLTextAreaElement, ValidatedTextareaProps>(
  ({ 
    label, 
    error, 
    helperText, 
    required = false, 
    variant = 'default',
    showCharacterCount = false,
    maxLength,
    value = '',
    className = '',
    ...props 
  }, ref) => {
    const getVariantClasses = () => {
      switch (variant) {
        case 'error':
          return 'border-red-500 focus:border-red-500 focus:ring-red-500';
        case 'success':
          return 'border-green-500 focus:border-green-500 focus:ring-green-500';
        default:
          return error 
            ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
            : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500';
      }
    };

    const characterCount = typeof value === 'string' ? value.length : 0;
    const isNearLimit = maxLength && characterCount > maxLength * 0.8;
    const isOverLimit = maxLength && characterCount > maxLength;

    return (
      <div className="space-y-2">
        {label && (
          <label className="block text-sm font-medium text-gray-700">
            {label}
            {required && <span className="text-red-500 ml-1">*</span>}
          </label>
        )}
        
        <div className="relative">
          <textarea
            ref={ref}
            value={value}
            className={`
              block w-full px-4 py-3 border rounded-lg shadow-sm
              placeholder-gray-400 transition-colors duration-200
              resize-vertical min-h-[100px]
              ${getVariantClasses()}
              ${className}
            `}
            {...props}
          />
          
          {/* Character Count */}
          {showCharacterCount && maxLength && (
            <div className="absolute bottom-2 right-2 text-xs">
              <span className={`
                ${isOverLimit ? 'text-red-500' : isNearLimit ? 'text-yellow-500' : 'text-gray-400'}
              `}>
                {characterCount}/{maxLength}
              </span>
            </div>
          )}
        </div>

        {/* Error Message */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex items-center space-x-2 text-red-600 text-sm"
            >
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Helper Text */}
        {helperText && !error && (
          <p className="text-sm text-gray-500">{helperText}</p>
        )}
      </div>
    );
  }
);

ValidatedTextarea.displayName = 'ValidatedTextarea';

export default ValidatedTextarea;
