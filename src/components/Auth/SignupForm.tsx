import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Mail, Lock, User, Phone, Users, Shield } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSignupValidation } from '../../hooks/useFormValidation';
import ValidatedInput from '../UI/ValidatedInput';
import ValidatedSelect from '../UI/ValidatedSelect';

interface SignupFormProps {
  onToggleMode: () => void;
  onToggleUserType: () => void;
  isOfficer: boolean;
}

const SignupForm: React.FC<SignupFormProps> = ({ onToggleMode, onToggleUserType, isOfficer }) => {
  const { signup } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: 'citizen' as 'citizen' | 'officer' | 'admin'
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
  } = useSignupValidation();

  const validateForm = async () => {
    const result = await validate(formData);
    return result.isValid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!(await validateForm())) return;

    setLoading(true);
    try {
      await signup(formData.email, formData.password, formData.name, formData.phone || undefined, formData.role);
    } catch (error) {
      console.error('Signup error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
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
          className="w-16 h-16 bg-gradient-to-br from-green-500 to-green-700 rounded-2xl flex items-center justify-center mx-auto mb-4"
        >
          <Users className="w-8 h-8 text-white" />
        </motion.div>
        <h2 className="text-3xl font-bold text-gray-900">Create Account</h2>
        <p className="text-gray-600 mt-2">Join the movement for better governance</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <ValidatedInput
          label="Full Name"
          type="text"
          name="name"
          value={formData.name}
          onChange={handleChange}
          placeholder="Enter your full name"
          error={getError('name')}
          required
          leftIcon={<User className="w-5 h-5" />}
        />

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

        <ValidatedInput
          label="Phone Number (Optional)"
          type="tel"
          name="phone"
          value={formData.phone}
          onChange={handleChange}
          placeholder="+91 9876543210"
          error={getError('phone')}
          leftIcon={<Phone className="w-5 h-5" />}
        />

        <ValidatedInput
          label="Password"
          type={showPassword ? 'text' : 'password'}
          name="password"
          value={formData.password}
          onChange={handleChange}
          placeholder="Create a strong password"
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

        <ValidatedInput
          label="Confirm Password"
          type={showPassword ? 'text' : 'password'}
          name="confirmPassword"
          value={formData.confirmPassword}
          onChange={handleChange}
          placeholder="Confirm your password"
          error={getError('confirmPassword')}
          required
          leftIcon={<Lock className="w-5 h-5" />}
        />

        <ValidatedSelect
          label="Account Type"
          name="role"
          value={formData.role}
          onChange={handleChange}
          error={getError('role')}
          required
          options={[
            { value: 'citizen', label: 'Citizen' },
            { value: 'officer', label: 'Government Officer' },
            { value: 'admin', label: 'Administrator' }
          ]}
          placeholder="Select your account type"
        />

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          type="submit"
          disabled={loading || isValidating}
          className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-semibold py-3 px-4 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Creating Account...' : isValidating ? 'Validating...' : 'Create Account'}
        </motion.button>
      </form>

      <div className="mt-6 text-center">
        <p className="text-gray-600">
          Already have an account?{' '}
          <button
            onClick={onToggleMode}
            className="text-green-600 hover:text-green-700 font-medium"
          >
            Sign in here
          </button>
        </p>
        {!isOfficer && (
          <p className="text-sm text-gray-500 mt-2">
            💡 Citizens can also sign in with Google for faster access
          </p>
        )}
      </div>

      <div className="mt-6">
        <button
          onClick={onToggleUserType}
          className="w-full flex items-center justify-center space-x-2 py-3 px-4 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
        >
          <Shield className="w-5 h-5" />
          <span>Government Officer? Login here</span>
        </button>
      </div>
    </motion.div>
  );
};

export default SignupForm;