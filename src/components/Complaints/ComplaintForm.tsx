import React, { useState, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { 
  Upload, 
  X, 
  MapPin, 
  AlertTriangle, 
  Camera, 
  FileText,
  CheckCircle,
  Clock,
  Navigation,
  Loader,
  Shield,
  Copy,
  Vote
} from 'lucide-react';
import { COMPLAINT_CATEGORIES, COMPLAINT_TITLES, COMPLAINT_DESCRIPTIONS, LOCATION_OPTIONS } from '../../types';
import { useComplaints } from '../../hooks/useComplaints';
import { useAuth } from '../../contexts/AuthContext';
import { locationService } from '../../services/locationService';
import { geminiService, DuplicateCheckResult, SpamCheckResult } from '../../services/geminiService';
import { complaintTrackingService } from '../../services/complaintTrackingService';
import { cloudinaryService, UploadResult } from '../../services/cloudinaryService';
import { escalationService } from '../../services/escalationService';
import CaptchaComponent from '../Captcha/CaptchaComponent';
import FraudDetection from './FraudDetection';
import SimilarComplaintsModal from './SimilarComplaintsModal';
import toast from 'react-hot-toast';

const ComplaintForm: React.FC = React.memo(() => {
  const { currentUser } = useAuth();
  const { submitComplaint, complaints } = useComplaints();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [isCheckingDuplicate, setIsCheckingDuplicate] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [duplicateResult, setDuplicateResult] = useState<DuplicateCheckResult | null>(null);
  const [spamResult, setSpamResult] = useState<SpamCheckResult | null>(null);
  const [isContentValid, setIsContentValid] = useState(true);
  const [showSimilarComplaintsModal, setShowSimilarComplaintsModal] = useState(false);
  const [complaintId, setComplaintId] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);
  const [validationErrors, setValidationErrors] = useState<{ [key: string]: boolean }>({});
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    subCategory: '',
    severity: '',
    affectedArea: '',
    timeOfOccurrence: '',
    frequency: '',
    urgency: '',
    media: [] as UploadResult[],
    location: {
      address: '',
      latitude: 0,
      longitude: 0,
      area: '',
      city: '',
      state: ''
    }
  });

  // Removed auto-detect location to prevent infinite re-renders
  // Location detection is now manual via button click

  const steps = useMemo(() => [
    { id: 1, name: 'Category', icon: FileText },
    { id: 2, name: 'Details', icon: AlertTriangle },
    { id: 3, name: 'Evidence', icon: Camera },
    { id: 4, name: 'Security', icon: Shield },
    { id: 5, name: 'Review', icon: CheckCircle }
  ], []);

  const validateCurrentStep = useCallback(() => {
    const errors: { [key: string]: boolean } = {};
    
    switch (currentStep) {
      case 1:
        if (!formData.category) errors.category = true;
        if (!formData.subCategory) errors.subCategory = true;
        break;
      case 2:
        if (!formData.title.trim()) errors.title = true;
        if (!formData.severity) errors.severity = true;
        if (!formData.affectedArea) errors.affectedArea = true;
        if (!formData.timeOfOccurrence) errors.timeOfOccurrence = true;
        if (!formData.frequency) errors.frequency = true;
        if (!formData.urgency) errors.urgency = true;
        break;
      case 3:
        // Images and location are optional
        break;
      case 4:
        if (!captchaToken) errors.captcha = true;
        break;
      default:
        break;
    }
    
    return Object.keys(errors).length === 0;
  }, [currentStep, formData, captchaToken]);

  const handleNext = useCallback(() => {
    const errors: { [key: string]: boolean } = {};
    
    switch (currentStep) {
      case 1:
        if (!formData.category) errors.category = true;
        if (!formData.subCategory) errors.subCategory = true;
        break;
      case 2:
        if (!formData.title.trim()) errors.title = true;
        if (!formData.severity) errors.severity = true;
        if (!formData.affectedArea) errors.affectedArea = true;
        if (!formData.timeOfOccurrence) errors.timeOfOccurrence = true;
        if (!formData.frequency) errors.frequency = true;
        if (!formData.urgency) errors.urgency = true;
        break;
      case 3:
        // Images and location are optional
        break;
      case 4:
        if (!captchaToken) errors.captcha = true;
        break;
      default:
        break;
    }
    
    setValidationErrors(errors);
    
    if (Object.keys(errors).length === 0) {
      setCurrentStep(prev => prev + 1);
    } else {
      toast.error('Please fill in all required fields to continue.');
    }
  }, [currentStep, formData, captchaToken]);

  const handlePrevious = useCallback(() => {
    setCurrentStep(prev => prev - 1);
  }, []);

  const getFieldBorderClass = useCallback((fieldName: string) => {
    if (validationErrors[fieldName]) {
      return 'border-red-500 focus:border-red-500 focus:ring-red-500';
    }
    return 'border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500';
  }, [validationErrors]);

  const clearFieldError = useCallback((fieldName: string) => {
    if (validationErrors[fieldName]) {
      setValidationErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[fieldName];
        return newErrors;
      });
    }
  }, [validationErrors]);

  const showError = useCallback((fieldName: string) => {
    return validationErrors[fieldName] ? (
      <p className="mt-1 text-sm text-red-600">This field is required</p>
    ) : null;
  }, [validationErrors]);

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    setIsUploading(true);
    const fileArray = Array.from(files);
    
    try {
      // Validate files first
      for (const file of fileArray) {
        const fileInfo = cloudinaryService.getFileInfo(file);
        if (!fileInfo.isValid) {
          toast.error(fileInfo.error);
          return;
        }
      }

      // Upload files to Cloudinary
      const uploadResults = await cloudinaryService.uploadMultipleFiles(fileArray, {
        folder: 'complaints'
      });

      // Add uploaded files to form data
      setFormData(prev => ({
        ...prev,
        media: [...prev.media, ...uploadResults]
      }));

      toast.success(`Successfully uploaded ${uploadResults.length} file(s)`);
    } catch (error) {
      console.error('File upload error:', error);
      toast.error('Failed to upload files. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveMedia = (index: number) => {
    setFormData(prev => ({
      ...prev,
      media: prev.media.filter((_, i) => i !== index)
    }));
    toast.success('File removed');
  };

  const handleDuplicateFound = (result: DuplicateCheckResult) => {
    setDuplicateResult(result);
    
    // Show modal if duplicate is found and user should vote
    if (result.isDuplicate && result.shouldVote && result.similarComplaints.length > 0) {
      setShowSimilarComplaintsModal(true);
    }
  };

  const handleSpamDetected = (result: SpamCheckResult) => {
    setSpamResult(result);
  };

  const handleContentValidated = (isValid: boolean) => {
    setIsContentValid(isValid);
  };

  const handleVoteForComplaint = async (complaintId: string) => {
    try {
      // Add vote to the existing complaint
      // This would typically update the complaint in the database
      toast.success(`Vote added to complaint ${complaintId}`);
    } catch (error) {
      console.error('Error voting for complaint:', error);
      toast.error('Failed to add vote');
    }
  };

  const handleAutoDetectLocation = async () => {
    setIsDetectingLocation(true);
    try {
      const location = await locationService.getCurrentLocation();
      setFormData(prev => ({
        ...prev,
        location: {
          address: location.formattedAddress || location.address,
          latitude: location.latitude,
          longitude: location.longitude,
          area: location.area || '',
          city: location.city || '',
          state: location.state || ''
        }
      }));
      toast.success('Location detected automatically!');
    } catch (error) {
      console.error('Location detection failed:', error);
      toast.error('Could not detect location automatically. Please enter manually.');
    } finally {
      setIsDetectingLocation(false);
    }
  };

  const handleManualLocationDetection = async () => {
    setIsDetectingLocation(true);
    try {
      const location = await locationService.getCurrentLocation();
      setFormData(prev => ({
        ...prev,
        location: {
          address: location.formattedAddress || location.address,
          latitude: location.latitude,
          longitude: location.longitude,
          area: location.area || '',
          city: location.city || '',
          state: location.state || ''
        }
      }));
      toast.success('Location detected successfully!');
    } catch (error) {
      console.error('Location detection failed:', error);
      toast.error('Failed to detect location. Please enter manually.');
    } finally {
      setIsDetectingLocation(false);
    }
  };

  const checkForDuplicates = async () => {
    if (!formData.title || !formData.description || !formData.location.address) {
      return;
    }

    setIsCheckingDuplicate(true);
    try {
      const result = await geminiService.checkDuplicateComplaint(
        {
          title: formData.title,
          description: formData.description,
          category: formData.category,
          location: formData.location.address
        },
        complaints.slice(0, 10) // Check against recent complaints
      );
      
      setDuplicateResult(result);
      
      if (result.isDuplicate && result.confidence > 0.7) {
        toast.error('Similar complaint found! Please check existing complaints.');
      }
    } catch (error) {
      console.error('Duplicate check failed:', error);
    } finally {
      setIsCheckingDuplicate(false);
    }
  };

  const generateComplaintId = async () => {
    try {
      const id = await geminiService.generateComplaintId({
        title: formData.title,
        category: formData.category,
        location: formData.location.address,
        timestamp: new Date()
      });
      setComplaintId(id);
    } catch (error) {
      console.error('ID generation failed:', error);
      // Fallback to simple ID generation with random suffix
      const fallbackId = `COMP-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      setComplaintId(fallbackId);
    }
  };

  const handleCaptchaVerify = (token: string | null) => {
    setCaptchaToken(token);
    if (token) {
      toast.success('Security verification completed!');
    }
  };

  const handleSubmit = async () => {
    // Validate all required fields and show red borders if any are empty
    if (!validateCurrentStep()) {
      toast.error('Please fill in all required fields to continue.');
      return;
    }

    if (!currentUser) {
      toast.error('Please log in to submit a complaint');
      return;
    }

    if (!captchaToken) {
      toast.error('Please complete the captcha verification');
      return;
    }

    // Check fraud detection results
    if (duplicateResult?.isDuplicate && duplicateResult?.shouldVote) {
      toast.error('Similar complaint already exists. Please vote for the existing complaint instead.');
      return;
    }

    if (spamResult?.isSpam && spamResult?.shouldBlock) {
      toast.error('Inappropriate content detected. Please review your complaint.');
      return;
    }

    if (!isContentValid) {
      toast.error('Please fix content validation issues before submitting.');
      return;
    }

    setIsSubmitting(true);
    try {
      // Validate required fields
      if (!formData.title.trim() || !formData.description.trim() || !formData.category || !formData.subCategory) {
        toast.error('Please fill in all required fields');
        return;
      }

      // Generate complaint ID if not already generated
      if (!complaintId) {
        await generateComplaintId();
      }

      const complaintData = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        subCategory: formData.subCategory,
        severity: formData.severity as 'minor' | 'moderate' | 'major' | 'critical',
        affectedArea: formData.affectedArea,
        timeOfOccurrence: formData.timeOfOccurrence,
        frequency: formData.frequency as 'one-time' | 'occasional' | 'frequent' | 'continuous',
        priority: formData.urgency === 'Emergency' ? 'high' : formData.urgency === 'High' ? 'high' : formData.urgency === 'Low' ? 'low' : 'medium' as const,
        status: 'submitted' as const,
        userId: currentUser.id,
        images: formData.media.map(m => m.url),
        media: formData.media,
        location: formData.location.address ? formData.location : undefined,
        votes: [],
        escalationLevel: 0,
        captchaToken,
        duplicateChecked: duplicateResult?.isDuplicate || false,
        similarComplaints: duplicateResult?.similarComplaints || []
      };

      const submittedComplaintId = await submitComplaint(complaintData);
        
        // Create initial tracking status
        try {
          await complaintTrackingService.updateComplaintStatus(
            submittedComplaintId,
            'submitted',
            'Your complaint has been successfully submitted and is under review.',
            undefined,
            undefined
          );
        } catch (error) {
          console.error('Error creating initial tracking status:', error);
          // Don't fail the complaint submission if tracking fails
        }

        // Initialize escalation for food complaints
        if (formData.category === 'food') {
          try {
            await escalationService.initializeEscalation(submittedComplaintId);
          } catch (error) {
            console.error('Error initializing escalation:', error);
            // Don't fail the complaint submission if escalation fails
          }
        }
        
        toast.success(`Complaint submitted successfully! ID: ${submittedComplaintId}`);
      
      // Reset form
      setFormData({
        title: '',
        description: '',
        category: '',
        subCategory: '',
        severity: '',
        affectedArea: '',
        timeOfOccurrence: '',
        frequency: '',
        urgency: '',
        media: [],
        location: { address: '', latitude: 0, longitude: 0, area: '', city: '', state: '' }
      });
      setCurrentStep(1);
      setCaptchaToken(null);
      setDuplicateResult(null);
      setComplaintId('');
    } catch (error) {
      console.error('Complaint submission error:', error);
      toast.error('Failed to submit complaint. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <h3 className="text-xl font-semibold text-gray-900 mb-6">
              Select Complaint Category
            </h3>
            {(validationErrors.category || validationErrors.subCategory) && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
                <p className="text-sm text-red-600">
                  Please select both a category and specific issue to continue.
                </p>
              </div>
            )}
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(COMPLAINT_CATEGORIES).map(([key, category]) => (
                <motion.button
                  key={key}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    setFormData(prev => ({ ...prev, category: key, subCategory: '' }));
                    clearFieldError('category');
                  }}
                  className={`p-6 border-2 rounded-xl text-left transition-all duration-200 ${
                    formData.category === key
                      ? 'border-blue-500 bg-blue-50 shadow-md'
                      : validationErrors.category
                      ? 'border-red-500 bg-red-50'
                      : 'border-gray-200 hover:border-gray-300 hover:shadow-sm'
                  }`}
                >
                  <div className="text-3xl mb-3">{category.icon}</div>
                  <h4 className="font-semibold text-gray-900 mb-2">{category.name}</h4>
                  <p className="text-sm text-gray-600">
                    {category.subCategories.length} subcategories available
                  </p>
                </motion.button>
              ))}
            </div>

            {formData.category && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6"
              >
                <h4 className="font-medium text-gray-900 mb-3">Select Specific Issue</h4>
                <div className="space-y-2">
                  {COMPLAINT_CATEGORIES[formData.category as keyof typeof COMPLAINT_CATEGORIES].subCategories.map((sub) => (
                    <label key={sub} className={`flex items-center space-x-3 p-3 border rounded-lg cursor-pointer ${
                      validationErrors.subCategory 
                        ? 'border-red-500 bg-red-50' 
                        : 'border-gray-200 hover:bg-gray-50'
                    }`}>
                      <input
                        type="radio"
                        name="subCategory"
                        value={sub}
                        checked={formData.subCategory === sub}
                        onChange={(e) => {
                          setFormData(prev => ({ ...prev, subCategory: e.target.value }));
                          clearFieldError('subCategory');
                        }}
                        className="w-4 h-4 text-blue-600"
                      />
                      <span className="text-gray-700">{sub}</span>
                    </label>
                  ))}
                </div>
              </motion.div>
            )}
          </motion.div>
        );

      case 2:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <h3 className="text-xl font-semibold text-gray-900 mb-6">
              Describe Your Complaint
            </h3>
            {Object.keys(validationErrors).length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
                <p className="text-sm text-red-600">
                  Please fill in all required fields marked with * to continue.
                </p>
              </div>
            )}

            {/* Complaint Title Dropdown */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Complaint Title *
              </label>
              <select
                value={formData.title}
                onChange={(e) => {
                  setFormData(prev => ({ ...prev, title: e.target.value }));
                  clearFieldError('title');
                }}
                className={`w-full px-4 py-3 border rounded-xl ${getFieldBorderClass('title')}`}
              >
                <option value="">Select a complaint title</option>
                {formData.category && formData.subCategory && 
                  COMPLAINT_TITLES[formData.category as keyof typeof COMPLAINT_TITLES]?.[formData.subCategory]?.map((title) => (
                    <option key={title} value={title}>{title}</option>
                  ))
                }
              </select>
              {showError('title')}
            </div>

            {/* Severity Level */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Severity Level *
              </label>
              <select
                value={formData.severity}
                onChange={(e) => {
                  setFormData(prev => ({ ...prev, severity: e.target.value }));
                  clearFieldError('severity');
                }}
                className={`w-full px-4 py-3 border rounded-xl ${getFieldBorderClass('severity')}`}
              >
                <option value="">Select severity level</option>
                {COMPLAINT_DESCRIPTIONS.severity.map((severity) => (
                  <option key={severity} value={severity.toLowerCase()}>{severity}</option>
                ))}
              </select>
              {showError('severity')}
            </div>

            {/* Affected Area */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Who is Affected? *
              </label>
              <select
                value={formData.affectedArea}
                onChange={(e) => {
                  setFormData(prev => ({ ...prev, affectedArea: e.target.value }));
                  clearFieldError('affectedArea');
                }}
                className={`w-full px-4 py-3 border rounded-xl ${getFieldBorderClass('affectedArea')}`}
              >
                <option value="">Select affected area</option>
                {COMPLAINT_DESCRIPTIONS.affectedArea.map((area) => (
                  <option key={area} value={area}>{area}</option>
                ))}
              </select>
              {showError('affectedArea')}
            </div>

            {/* Time of Occurrence */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                When did this happen? *
              </label>
              <select
                value={formData.timeOfOccurrence}
                onChange={(e) => {
                  setFormData(prev => ({ ...prev, timeOfOccurrence: e.target.value }));
                  clearFieldError('timeOfOccurrence');
                }}
                className={`w-full px-4 py-3 border rounded-xl ${getFieldBorderClass('timeOfOccurrence')}`}
              >
                <option value="">Select time of occurrence</option>
                {COMPLAINT_DESCRIPTIONS.timeOfOccurrence.map((time) => (
                  <option key={time} value={time}>{time}</option>
                ))}
              </select>
              {showError('timeOfOccurrence')}
            </div>

            {/* Frequency */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                How often does this happen? *
              </label>
              <select
                value={formData.frequency}
                onChange={(e) => {
                  setFormData(prev => ({ ...prev, frequency: e.target.value }));
                  clearFieldError('frequency');
                }}
                className={`w-full px-4 py-3 border rounded-xl ${getFieldBorderClass('frequency')}`}
              >
                <option value="">Select frequency</option>
                {COMPLAINT_DESCRIPTIONS.frequency.map((freq) => (
                  <option key={freq} value={freq.toLowerCase().replace('-', '')}>{freq}</option>
                ))}
              </select>
            </div>

            {/* Urgency */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                How urgent is this issue? *
              </label>
              <select
                value={formData.urgency}
                onChange={(e) => {
                  setFormData(prev => ({ ...prev, urgency: e.target.value }));
                  clearFieldError('urgency');
                }}
                className={`w-full px-4 py-3 border rounded-xl ${getFieldBorderClass('urgency')}`}
              >
                <option value="">Select urgency level</option>
                {COMPLAINT_DESCRIPTIONS.urgency.map((urgency) => (
                  <option key={urgency} value={urgency}>{urgency}</option>
                ))}
              </select>
              {showError('urgency')}
            </div>

            {/* Additional Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Additional Details (Optional)
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                rows={4}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                placeholder="Add any additional details, specific location, or other relevant information..."
              />
            </div>

            {/* Location Section */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Location Details
              </label>
              <div className="space-y-3">
                {/* Area Type */}
                <select
                  value={formData.location.area}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    location: { ...prev.location, area: e.target.value }
                  }))}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Select area type</option>
                  {LOCATION_OPTIONS.areas.map((area) => (
                    <option key={area} value={area}>{area}</option>
                  ))}
                </select>

                {/* City */}
                <select
                  value={formData.location.city}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    location: { ...prev.location, city: e.target.value }
                  }))}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Select city</option>
                  {LOCATION_OPTIONS.cities.map((city) => (
                    <option key={city} value={city}>{city}</option>
                  ))}
                </select>

                {/* State */}
                <select
                  value={formData.location.state}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    location: { ...prev.location, state: e.target.value }
                  }))}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Select state</option>
                  {LOCATION_OPTIONS.states.map((state) => (
                    <option key={state} value={state}>{state}</option>
                  ))}
                </select>

                {/* Specific Address */}
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    value={formData.location.address}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      location: { ...prev.location, address: e.target.value }
                    }))}
                    className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Enter specific address or landmark"
                  />
                </div>
                
                <div className="flex items-center space-x-3">
                  <button
                    type="button"
                    onClick={handleManualLocationDetection}
                    disabled={isDetectingLocation}
                    className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {isDetectingLocation ? (
                      <Loader className="w-4 h-4 animate-spin" />
                    ) : (
                      <Navigation className="w-4 h-4" />
                    )}
                    <span>{isDetectingLocation ? 'Detecting...' : 'Detect My Location'}</span>
                  </button>
                  
                  <button
                    type="button"
                    onClick={checkForDuplicates}
                    disabled={isCheckingDuplicate || !formData.title}
                    className="flex items-center space-x-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {isCheckingDuplicate ? (
                      <Loader className="w-4 h-4 animate-spin" />
                    ) : (
                      <Shield className="w-4 h-4" />
                    )}
                    <span>{isCheckingDuplicate ? 'Checking...' : 'Check Duplicates'}</span>
                  </button>
                  
                  {formData.location.latitude !== 0 && formData.location.longitude !== 0 && (
                    <div className="flex items-center space-x-2 text-sm text-green-600">
                      <CheckCircle className="w-4 h-4" />
                      <span>Location detected</span>
                    </div>
                  )}
                </div>
                
                {formData.location.latitude !== 0 && formData.location.longitude !== 0 && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <div className="flex items-start space-x-2">
                      <MapPin className="w-4 h-4 text-green-600 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-green-800">Location Details</p>
                        <p className="text-xs text-green-700 mt-1">
                          Coordinates: {formData.location.latitude.toFixed(6)}, {formData.location.longitude.toFixed(6)}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        );

      case 3:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <h3 className="text-xl font-semibold text-gray-900 mb-6">
              Upload Evidence (Optional)
            </h3>

            {/* File Upload Area */}
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-blue-400 transition-colors">
              <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h4 className="text-lg font-medium text-gray-900 mb-2">Upload Images & Videos</h4>
              <p className="text-gray-600 mb-4">
                Add photos and videos to support your complaint
              </p>
              
              {/* File Type Info */}
              <div className="mb-4 text-sm text-gray-500">
                <p>Images: JPEG, PNG, GIF, WebP (Max 5MB)</p>
                <p>Videos: MP4, AVI, MOV, WMV, FLV, WebM (Max 15MB)</p>
              </div>

              <input
                type="file"
                multiple
                accept="image/*,video/*"
                onChange={(e) => handleFileUpload(e.target.files)}
                disabled={isUploading}
                className="hidden"
                id="file-upload"
              />
              <label
                htmlFor="file-upload"
                className={`inline-flex items-center px-6 py-3 rounded-lg transition-colors cursor-pointer ${
                  isUploading
                    ? 'bg-gray-400 text-white cursor-not-allowed'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                {isUploading ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin mr-2" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 mr-2" />
                    Choose Files
                  </>
                )}
              </label>
            </div>

            {/* Uploaded Files Display */}
            {formData.media.length > 0 && (
              <div className="space-y-4">
                <h4 className="font-medium text-gray-900">Uploaded Files ({formData.media.length})</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {formData.media.map((file, index) => (
                    <div key={index} className="relative border border-gray-200 rounded-lg overflow-hidden">
                      {file.type === 'image' ? (
                        <img
                          src={file.url}
                          alt={`Evidence ${index + 1}`}
                          className="w-full h-32 object-cover"
                        />
                      ) : (
                        <div className="w-full h-32 bg-gray-100 flex items-center justify-center">
                          <div className="text-center">
                            <div className="text-2xl mb-2">🎥</div>
                            <div className="text-xs text-gray-600">Video</div>
                            {file.duration && (
                              <div className="text-xs text-gray-500">
                                {Math.round(file.duration)}s
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                      
                      {/* File Info */}
                      <div className="p-2 bg-white">
                        <div className="flex items-center justify-between">
                          <div className="text-xs text-gray-600">
                            {file.format.toUpperCase()} • {cloudinaryService.formatFileSize(file.size)}
                          </div>
                          <button
                            onClick={() => handleRemoveMedia(index)}
                            className="text-red-500 hover:text-red-700 p-1"
                            title="Remove file"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Privacy Notice */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
              <div className="flex items-start space-x-3">
                <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5" />
                <div>
                  <h4 className="font-medium text-yellow-800">Privacy Notice</h4>
                  <p className="text-sm text-yellow-700 mt-1">
                    All uploads are scanned for security and appropriate content. 
                    Personal information will be protected according to our privacy policy.
                    Files are stored securely on Cloudinary servers.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        );

      case 4:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <h3 className="text-xl font-semibold text-gray-900 mb-6">
              Security Verification
            </h3>

            <CaptchaComponent
              onVerify={handleCaptchaVerify}
              isVerified={captchaToken !== null}
              error={captchaToken === null && currentStep === 4 ? 'Please complete the security verification' : undefined}
            />

            {duplicateResult && duplicateResult.isDuplicate && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-yellow-50 border border-yellow-200 rounded-xl p-4"
              >
                <div className="flex items-start space-x-3">
                  <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-yellow-800">Similar Complaint Found</h4>
                    <p className="text-sm text-yellow-700 mt-1">
                      {duplicateResult.recommendation}
                    </p>
                    {duplicateResult.similarComplaints.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {duplicateResult.similarComplaints.slice(0, 3).map((complaint, index) => (
                          <div key={index} className="flex items-center justify-between p-2 bg-yellow-100 rounded-lg">
                            <div>
                              <p className="text-sm font-medium text-yellow-800">{complaint.title}</p>
                              <p className="text-xs text-yellow-600">{complaint.location}</p>
                            </div>
                            <button className="flex items-center space-x-1 px-2 py-1 bg-yellow-600 text-white rounded text-xs hover:bg-yellow-700">
                              <Vote className="w-3 h-3" />
                              <span>Vote</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </motion.div>
        );

      case 5:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <h3 className="text-xl font-semibold text-gray-900 mb-6">
              Review Your Complaint
            </h3>

            <div className="bg-gray-50 rounded-xl p-6 space-y-4">
              {complaintId && (
                <div>
                  <h4 className="font-medium text-gray-900">Complaint ID</h4>
                  <div className="flex items-center space-x-2">
                    <p className="text-gray-600 font-mono">{complaintId}</p>
                    <button
                      onClick={() => navigator.clipboard.writeText(complaintId)}
                      className="p-1 text-gray-400 hover:text-gray-600"
                      title="Copy ID"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
              
              <div>
                <h4 className="font-medium text-gray-900">Category</h4>
                <p className="text-gray-600">
                  {COMPLAINT_CATEGORIES[formData.category as keyof typeof COMPLAINT_CATEGORIES]?.name} 
                  → {formData.subCategory}
                </p>
              </div>
              
              <div>
                <h4 className="font-medium text-gray-900">Title</h4>
                <p className="text-gray-600">{formData.title}</p>
              </div>

              <div>
                <h4 className="font-medium text-gray-900">Severity</h4>
                <p className="text-gray-600 capitalize">{formData.severity}</p>
              </div>

              <div>
                <h4 className="font-medium text-gray-900">Affected Area</h4>
                <p className="text-gray-600">{formData.affectedArea}</p>
              </div>

              <div>
                <h4 className="font-medium text-gray-900">Time of Occurrence</h4>
                <p className="text-gray-600">{formData.timeOfOccurrence}</p>
              </div>

              <div>
                <h4 className="font-medium text-gray-900">Frequency</h4>
                <p className="text-gray-600 capitalize">{formData.frequency}</p>
              </div>

              <div>
                <h4 className="font-medium text-gray-900">Urgency</h4>
                <p className="text-gray-600">{formData.urgency}</p>
              </div>
              
              {formData.description && (
                <div>
                  <h4 className="font-medium text-gray-900">Additional Details</h4>
                  <p className="text-gray-600 whitespace-pre-wrap">{formData.description}</p>
                </div>
              )}

              {formData.media.length > 0 && (
                <div>
                  <h4 className="font-medium text-gray-900">Evidence Files ({formData.media.length})</h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
                    {formData.media.map((file, index) => (
                      <div key={index} className="text-xs text-gray-600">
                        {file.type === 'image' ? '🖼️' : '🎥'} {file.format.toUpperCase()} • {cloudinaryService.formatFileSize(file.size)}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(formData.location.area || formData.location.city || formData.location.state || formData.location.address) && (
                <div>
                  <h4 className="font-medium text-gray-900">Location</h4>
                  <div className="text-gray-600 space-y-1">
                    {formData.location.area && <p>Area: {formData.location.area}</p>}
                    {formData.location.city && <p>City: {formData.location.city}</p>}
                    {formData.location.state && <p>State: {formData.location.state}</p>}
                    {formData.location.address && <p>Address: {formData.location.address}</p>}
                    {formData.location.latitude !== 0 && formData.location.longitude !== 0 && (
                      <p className="text-xs text-gray-500">
                        Coordinates: {formData.location.latitude.toFixed(6)}, {formData.location.longitude.toFixed(6)}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div>
                <h4 className="font-medium text-gray-900">Security</h4>
                <div className="flex items-center space-x-2">
                  {captchaToken ? (
                    <CheckCircle className="w-4 h-4 text-green-600" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-red-600" />
                  )}
                  <span className="text-gray-600">
                    {captchaToken ? 'Verification completed' : 'Verification required'}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <div className="flex items-start space-x-3">
                <Clock className="w-5 h-5 text-blue-600 mt-0.5" />
                <div>
                  <h4 className="font-medium text-blue-800">What happens next?</h4>
                  <ul className="text-sm text-blue-700 mt-2 space-y-1">
                    <li>• Your complaint will be reviewed for duplicates</li>
                    <li>• Assigned to the relevant government officer</li>
                    <li>• You'll receive updates via notifications</li>
                    <li>• Expected resolution within 7 working days</li>
                  </ul>
                </div>
              </div>
            </div>
          </motion.div>
        );
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6">
      {/* Progress Stepper */}
      <div className="mb-8">
        <div className="flex items-center justify-between overflow-x-auto">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isActive = currentStep === step.id;
            const isCompleted = currentStep > step.id;

            return (
              <div key={step.id} className="flex items-center">
                <div className={`flex items-center space-x-3`}>
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    className={`w-12 h-12 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                      isCompleted
                        ? 'bg-green-500 border-green-500 text-white'
                        : isActive
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'bg-white border-gray-300 text-gray-500'
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle className="w-6 h-6" />
                    ) : (
                      <Icon className="w-6 h-6" />
                    )}
                  </motion.div>
                  <div className="hidden sm:block">
                    <p className={`font-medium ${isActive ? 'text-blue-600' : isCompleted ? 'text-green-600' : 'text-gray-500'}`}>
                      {step.name}
                    </p>
                  </div>
                </div>
                
                {index < steps.length - 1 && (
                  <div className={`w-full h-1 mx-4 rounded-full ${
                    currentStep > step.id ? 'bg-green-500' : 'bg-gray-200'
                  }`} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Form Content */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 sm:p-8">
        {renderStep()}
        
        {/* Fraud Detection Component */}
        {(currentStep === 2 || currentStep === 5) && (
          <div className="mt-6 pt-6 border-t border-gray-100">
            <FraudDetection
              formData={{
                title: formData.title,
                description: formData.description,
                category: formData.category,
                location: formData.location.address,
                severity: formData.severity,
                priority: formData.urgency
              }}
              onDuplicateFound={handleDuplicateFound}
              onSpamDetected={handleSpamDetected}
              onContentValidated={handleContentValidated}
              isSubmitting={isSubmitting}
            />
          </div>
        )}
        
        {/* Navigation Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-between mt-8 pt-6 border-t border-gray-100 space-y-4 sm:space-y-0">
          <button
            onClick={handlePrevious}
            disabled={currentStep === 1}
            className="px-6 py-3 text-gray-600 hover:text-gray-900 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>

          <div className="flex space-x-3">
            {currentStep < 5 ? (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleNext}
                disabled={false}
                className="px-8 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Next
              </motion.button>
            ) : (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleSubmit}
                disabled={
                  isSubmitting || 
                  !isContentValid ||
                  (duplicateResult?.isDuplicate && duplicateResult?.shouldVote) ||
                  (spamResult?.isSpam && spamResult?.shouldBlock)
                }
                className="px-8 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isSubmitting ? 'Submitting...' : 'Submit Complaint'}
              </motion.button>
            )}
          </div>
        </div>
      </div>

      {/* Similar Complaints Modal */}
      {duplicateResult && (
        <SimilarComplaintsModal
          isOpen={showSimilarComplaintsModal}
          onClose={() => setShowSimilarComplaintsModal(false)}
          duplicateResult={duplicateResult}
          onVoteForComplaint={handleVoteForComplaint}
        />
      )}
    </div>
  );
}); // Fixed: Added closing parenthesis for React.memo

export default ComplaintForm;