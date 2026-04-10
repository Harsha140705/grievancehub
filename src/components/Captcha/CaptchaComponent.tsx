import React, { useRef, useEffect } from 'react';
import ReCAPTCHA from 'react-google-recaptcha';
import { motion } from 'framer-motion';
import { Shield, AlertTriangle, CheckCircle } from 'lucide-react';

interface CaptchaComponentProps {
  onVerify: (token: string | null) => void;
  isVerified: boolean;
  error?: string;
  theme?: 'light' | 'dark';
  size?: 'normal' | 'compact';
}

const CaptchaComponent: React.FC<CaptchaComponentProps> = ({
  onVerify,
  isVerified,
  error,
  theme = 'light',
  size = 'normal'
}) => {
  const recaptchaRef = useRef<ReCAPTCHA>(null);

  const handleVerify = (token: string | null) => {
    onVerify(token);
  };

  const handleExpired = () => {
    onVerify(null);
  };

  const handleError = () => {
    onVerify(null);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      <div className="flex items-center space-x-3">
        <Shield className="w-5 h-5 text-blue-600" />
        <h3 className="text-lg font-semibold text-gray-900">Security Verification</h3>
      </div>
      
      <p className="text-sm text-gray-600">
        Please complete the security check to prevent spam and ensure you're a real person.
      </p>

      <div className="flex justify-center">
        {/* For development/testing, use a simple checkbox instead of reCAPTCHA */}
        <div className="flex items-center space-x-3 p-4 border border-gray-300 rounded-lg bg-white">
          <input
            type="checkbox"
            id="captcha-checkbox"
            onChange={(e) => handleVerify(e.target.checked ? 'test-token' : null)}
            className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
          />
          <label htmlFor="captcha-checkbox" className="text-sm text-gray-700">
            I'm not a robot
          </label>
        </div>
        
        {/* Uncomment for production with real reCAPTCHA */}
        {/*
        <ReCAPTCHA
          ref={recaptchaRef}
          sitekey="6LcXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX" // Replace with your reCAPTCHA site key
          onChange={handleVerify}
          onExpired={handleExpired}
          onError={handleError}
          theme={theme}
          size={size}
        />
        */}
      </div>

      {isVerified && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex items-center space-x-2 text-green-600 bg-green-50 p-3 rounded-lg"
        >
          <CheckCircle className="w-5 h-5" />
          <span className="text-sm font-medium">Verification completed successfully!</span>
        </motion.div>
      )}

      {error && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex items-center space-x-2 text-red-600 bg-red-50 p-3 rounded-lg"
        >
          <AlertTriangle className="w-5 h-5" />
          <span className="text-sm font-medium">{error}</span>
        </motion.div>
      )}

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
        <p className="text-xs text-blue-700">
          <strong>Why this verification?</strong> This helps us prevent spam complaints and ensures 
          that real citizens can submit genuine grievances efficiently.
        </p>
      </div>
    </motion.div>
  );
};

export default CaptchaComponent;
