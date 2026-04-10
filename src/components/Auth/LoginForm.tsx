import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Mail, Lock, Shield, Users } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { setupOfficerAccounts } from '../../utils/setupOfficerAccounts';
import { setupTestCitizenAccounts } from '../../utils/setupTestAccounts';
import { useLoginValidation } from '../../hooks/useFormValidation';
import ValidatedInput from '../UI/ValidatedInput';

interface LoginFormProps {
  onToggleMode: () => void;
  onToggleUserType: () => void;
  isOfficer: boolean;
}

const LoginForm: React.FC<LoginFormProps> = ({ onToggleMode, onToggleUserType, isOfficer }) => {
  const { login, loginWithGoogle } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const {
    validate,
    validateField,
    hasError,
    getError,
    getFieldErrorClass,
    clearErrors,
    isValidating
  } = useLoginValidation();

  const validateForm = async () => {
    const result = await validate(formData);
    return result.isValid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!(await validateForm())) return;

    setLoading(true);
    try {
      await login(formData.email, formData.password);
    } catch (error) {
      console.error('Login error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Real-time field validation
    if (value.trim()) {
      await validateField(name, value);
    } else {
      clearErrors();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="w-full max-w-md mx-auto"
    >
      <div className="text-center mb-8">
        <motion.div
          initial={{ scale: 0.8 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.1, duration: 0.3 }}
          className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center mb-4 ${
            isOfficer 
              ? 'bg-gradient-to-br from-purple-500 to-purple-700' 
              : 'bg-gradient-to-br from-blue-500 to-blue-700'
          }`}
        >
          {isOfficer ? <Shield className="w-8 h-8 text-white" /> : <Users className="w-8 h-8 text-white" />}
        </motion.div>
        <h2 className="text-3xl font-bold text-gray-900">
          {isOfficer ? 'Officer Login' : 'Citizen Login'}
        </h2>
        <p className="text-gray-600 mt-2">
          {isOfficer 
            ? 'Access your government dashboard' 
            : 'Submit and track your complaints'
          }
        </p>
      </div>

      <div className="mb-6">
        <button
          onClick={onToggleUserType}
          className="w-full flex items-center justify-center space-x-2 py-3 px-4 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
        >
          {isOfficer ? <Users className="w-5 h-5" /> : <Shield className="w-5 h-5" />}
          <span>Switch to {isOfficer ? 'Citizen' : 'Government Officer'} Login</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <ValidatedInput
          label="Email Address"
          type="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          placeholder={isOfficer ? "officer@government.in" : "your@email.com"}
          error={getError('email')}
          required
          leftIcon={<Mail className="w-5 h-5" />}
        />

        <ValidatedInput
          label="Password"
          type={showPassword ? 'text' : 'password'}
          name="password"
          value={formData.password}
          onChange={handleChange}
          placeholder="Enter your password"
          error={getError('password')}
          required
          leftIcon={<Lock className="w-5 h-5" />}
          rightIcon={
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="text-gray-400 hover:text-gray-600"
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          }
        />

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          type="submit"
          disabled={loading || isValidating}
          className={`w-full py-3 px-4 rounded-xl text-white font-semibold transition-colors ${
            isOfficer
              ? 'bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800'
              : 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          {loading ? 'Signing In...' : isValidating ? 'Validating...' : 'Sign In'}
        </motion.button>

        {/* Google Sign-in Button - Only for Citizens */}
        {!isOfficer && (
          <>
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">Or continue with</span>
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={async () => {
                setLoading(true);
                try {
                  await loginWithGoogle();
                } catch (error) {
                  console.error('Google login error:', error);
                } finally {
                  setLoading(false);
                }
              }}
              disabled={loading}
              className="w-full flex items-center justify-center space-x-3 py-3 px-4 border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span className="text-gray-700 font-medium">
                {loading ? 'Signing in...' : 'Continue with Google'}
              </span>
            </motion.button>
          </>
        )}

        {/* Test Accounts Info */}
        {process.env.NODE_ENV === 'development' && (
          <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-xl">
            <h4 className="text-sm font-semibold text-blue-800 mb-2">🧪 Test Accounts:</h4>
            <div className="text-xs text-blue-700 space-y-1">
              {isOfficer ? (
                <>
                  <div>👨‍💼 <strong>Food Officer:</strong> foodofficer1@gmail.com / food@123</div>
                  <div>👨‍💼 <strong>Education Officer:</strong> educationofficer1@gmail.com / education@123</div>
                  <div>👨‍💼 <strong>Roads Officer:</strong> roadsofficer1@gmail.com / roads@123</div>
                  <div>👨‍💼 <strong>Electricity Officer:</strong> electricityofficer1@gmail.com / electricity@123</div>
                </>
              ) : (
                <>
                  <div>👤 <strong>Test Citizen:</strong> test@citizen.com / test123</div>
                  <div>👤 <strong>John Doe:</strong> user@example.com / password123</div>
                </>
              )}
            </div>
            
            {isOfficer ? (
              <button
                type="button"
                onClick={async () => {
                  try {
                    await setupOfficerAccounts();
                  } catch (error) {
                    console.error('Error setting up officer accounts:', error);
                  }
                }}
                className="mt-3 w-full py-2 px-3 bg-green-600 text-white text-xs rounded-lg hover:bg-green-700 transition-colors"
              >
                🔧 Setup Officer Accounts
              </button>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  try {
                    await setupTestCitizenAccounts();
                  } catch (error) {
                    console.error('Error setting up citizen accounts:', error);
                  }
                }}
                className="mt-3 w-full py-2 px-3 bg-green-600 text-white text-xs rounded-lg hover:bg-green-700 transition-colors"
              >
                🔧 Setup Test Citizen Accounts
              </button>
            )}
          </div>
        )}
      </form>

      {!isOfficer && (
        <div className="mt-6 text-center">
          <p className="text-gray-600">
            Don't have an account?{' '}
            <button
              onClick={onToggleMode}
              className="text-blue-600 hover:text-blue-700 font-medium"
            >
              Sign up here
            </button>
          </p>
        </div>
      )}

      {isOfficer && (
        <div className="mt-6 p-4 bg-purple-50 rounded-xl">
          <p className="text-sm text-purple-700 text-center">
            <Shield className="w-4 h-4 inline mr-1" />
            Government Officer Access Only
          </p>
        </div>
      )}
    </motion.div>
  );
};

export default LoginForm;