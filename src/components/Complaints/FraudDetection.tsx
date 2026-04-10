import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, CheckCircle, XCircle, Vote, Shield, Clock } from 'lucide-react';
import { geminiService, DuplicateCheckResult, SpamCheckResult } from '../../services/geminiService';
import { useComplaints } from '../../hooks/useComplaints';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';

interface FraudDetectionProps {
  formData: {
    title: string;
    description: string;
    category: string;
    location: string;
    severity: string;
    priority: string;
  };
  onDuplicateFound: (result: DuplicateCheckResult) => void;
  onSpamDetected: (result: SpamCheckResult) => void;
  onContentValidated: (isValid: boolean) => void;
  isSubmitting: boolean;
}

const FraudDetection: React.FC<FraudDetectionProps> = ({
  formData,
  onDuplicateFound,
  onSpamDetected,
  onContentValidated,
  isSubmitting
}) => {
  const { complaints } = useComplaints();
  const { currentUser } = useAuth();
  const [duplicateResult, setDuplicateResult] = useState<DuplicateCheckResult | null>(null);
  const [spamResult, setSpamResult] = useState<SpamCheckResult | null>(null);
  const [contentValidation, setContentValidation] = useState<{
    title: { isValid: boolean; issues: string[] };
    description: { isValid: boolean; issues: string[] };
  }>({
    title: { isValid: true, issues: [] },
    description: { isValid: true, issues: [] }
  });
  const [isChecking, setIsChecking] = useState(false);

  // Debounced function for real-time checking
  const debouncedCheck = useCallback(
    (() => {
      let timeoutId: NodeJS.Timeout;
      return (checkFunction: () => void) => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(checkFunction, 2000); // 2 second delay to reduce API calls
      };
    })(),
    []
  );

  // Check for duplicates
  const checkDuplicates = async () => {
    if (!formData.title || !formData.description || !formData.location) return;

    try {
      setIsChecking(true);
      
      // Get recent complaints from the same location and category
      const recentComplaints = complaints.filter(complaint => 
        complaint.category === formData.category &&
        complaint.location.toLowerCase().includes(formData.location.toLowerCase()) &&
        new Date(complaint.createdAt).getTime() > Date.now() - (30 * 24 * 60 * 60 * 1000) // Last 30 days
      );

      const result = await geminiService.checkDuplicateComplaint(
        {
          title: formData.title,
          description: formData.description,
          category: formData.category,
          location: formData.location,
          severity: formData.severity,
          priority: formData.priority
        },
        recentComplaints.map(comp => ({
          id: comp.id,
          title: comp.title,
          description: comp.description,
          category: comp.category,
          location: comp.location,
          status: comp.status,
          createdAt: comp.createdAt,
          severity: comp.severity,
          priority: comp.priority
        }))
      );

      setDuplicateResult(result);
      onDuplicateFound(result);

      if (result.isDuplicate && result.shouldVote) {
        toast.error('Similar complaint already exists. Please vote for the existing complaint instead.');
      }
    } catch (error) {
      console.error('Error checking duplicates:', error);
    } finally {
      setIsChecking(false);
    }
  };

  // Check for spam/inappropriate content
  const checkSpam = async () => {
    if (!formData.title || !formData.description) return;

    try {
      setIsChecking(true);
      
      const userHistory = {
        totalComplaints: complaints.filter(c => c.userId === currentUser?.id).length,
        recentComplaints: complaints.filter(c => 
          c.userId === currentUser?.id && 
          new Date(c.createdAt).getTime() > Date.now() - (7 * 24 * 60 * 60 * 1000)
        ).length,
        avgComplaintsPerDay: complaints.filter(c => c.userId === currentUser?.id).length / 30
      };

      const result = await geminiService.checkSpamComplaint({
        title: formData.title,
        description: formData.description,
        userEmail: currentUser?.email || '',
        userHistory
      });

      setSpamResult(result);
      onSpamDetected(result);

      if (result.isSpam && result.shouldBlock) {
        toast.error('Inappropriate content detected. Please review your complaint.');
      }
    } catch (error) {
      console.error('Error checking spam:', error);
    } finally {
      setIsChecking(false);
    }
  };

  // Validate content in real-time
  const validateContent = async (content: string, type: 'title' | 'description') => {
    if (!content.trim()) return;

    try {
      const result = await geminiService.validateComplaintContent(content, type);
      
      setContentValidation(prev => ({
        ...prev,
        [type]: {
          isValid: result.isValid,
          issues: result.issues
        }
      }));

      if (!result.isValid && result.shouldBlock) {
        toast.error(`Invalid ${type}: ${result.issues.join(', ')}`);
      }
    } catch (error) {
      console.error(`Error validating ${type}:`, error);
    }
  };

  // Real-time checks
  useEffect(() => {
    if (formData.title && formData.description && formData.location) {
      debouncedCheck(() => {
        checkDuplicates();
        checkSpam();
      });
    }
  }, [formData.title, formData.description, formData.location, formData.category]);

  // Content validation
  useEffect(() => {
    if (formData.title) {
      debouncedCheck(() => validateContent(formData.title, 'title'));
    }
  }, [formData.title]);

  useEffect(() => {
    if (formData.description) {
      debouncedCheck(() => validateContent(formData.description, 'description'));
    }
  }, [formData.description]);

  // Overall validation status
  useEffect(() => {
    const isContentValid = contentValidation.title.isValid && contentValidation.description.isValid;
    const hasDuplicate = duplicateResult?.isDuplicate && duplicateResult?.shouldVote;
    const hasSpam = spamResult?.isSpam && spamResult?.shouldBlock;
    
    onContentValidated(isContentValid && !hasDuplicate && !hasSpam);
  }, [contentValidation, duplicateResult, spamResult, onContentValidated]);

  const shouldBlockSubmission = () => {
    return (
      (duplicateResult?.isDuplicate && duplicateResult?.shouldVote) ||
      (spamResult?.isSpam && spamResult?.shouldBlock) ||
      !contentValidation.title.isValid ||
      !contentValidation.description.isValid
    );
  };

  return (
    <div className="space-y-4">
      {/* Loading Indicator */}
      {isChecking && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center space-x-2 text-blue-600"
        >
          <Clock className="w-4 h-4 animate-spin" />
          <span className="text-sm">Checking for duplicates and validating content...</span>
        </motion.div>
      )}

      {/* Duplicate Detection */}
      <AnimatePresence>
        {duplicateResult && duplicateResult.isDuplicate && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-orange-50 border border-orange-200 rounded-lg p-4"
          >
            <div className="flex items-start space-x-3">
              <AlertTriangle className="w-5 h-5 text-orange-600 mt-0.5" />
              <div className="flex-1">
                <h4 className="font-medium text-orange-800 mb-2">
                  Similar Complaint Found
                </h4>
                <p className="text-sm text-orange-700 mb-3">
                  {duplicateResult.recommendation}
                </p>
                
                {duplicateResult.mostSimilarComplaint && (
                  <div className="bg-white rounded p-3 mb-3">
                    <p className="text-sm font-medium text-gray-900">
                      Most Similar Complaint:
                    </p>
                    <p className="text-sm text-gray-600">
                      {duplicateResult.mostSimilarComplaint.title}
                    </p>
                    <p className="text-xs text-gray-500">
                      Similarity: {Math.round(duplicateResult.mostSimilarComplaint.similarity * 100)}%
                    </p>
                  </div>
                )}

                {duplicateResult.shouldVote && (
                  <div className="flex items-center space-x-2">
                    <Vote className="w-4 h-4 text-orange-600" />
                    <span className="text-sm text-orange-700">
                      Consider voting for the existing complaint instead
                    </span>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Spam Detection */}
      <AnimatePresence>
        {spamResult && spamResult.isSpam && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-red-50 border border-red-200 rounded-lg p-4"
          >
            <div className="flex items-start space-x-3">
              <XCircle className="w-5 h-5 text-red-600 mt-0.5" />
              <div className="flex-1">
                <h4 className="font-medium text-red-800 mb-2">
                  Inappropriate Content Detected
                </h4>
                <p className="text-sm text-red-700 mb-2">
                  {spamResult.recommendation}
                </p>
                
                {spamResult.inappropriateWords.length > 0 && (
                  <div className="mb-2">
                    <p className="text-xs text-red-600 font-medium">Inappropriate words detected:</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {spamResult.inappropriateWords.map((word, index) => (
                        <span key={index} className="bg-red-100 text-red-800 text-xs px-2 py-1 rounded">
                          {word}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {spamResult.fraudIndicators.length > 0 && (
                  <div>
                    <p className="text-xs text-red-600 font-medium">Fraud indicators:</p>
                    <ul className="text-xs text-red-700 mt-1 space-y-1">
                      {spamResult.fraudIndicators.map((indicator, index) => (
                        <li key={index}>• {indicator}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Content Validation */}
      <AnimatePresence>
        {(!contentValidation.title.isValid || !contentValidation.description.isValid) && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-yellow-50 border border-yellow-200 rounded-lg p-4"
          >
            <div className="flex items-start space-x-3">
              <Shield className="w-5 h-5 text-yellow-600 mt-0.5" />
              <div className="flex-1">
                <h4 className="font-medium text-yellow-800 mb-2">
                  Content Validation Issues
                </h4>
                
                {!contentValidation.title.isValid && (
                  <div className="mb-2">
                    <p className="text-sm font-medium text-yellow-700">Title issues:</p>
                    <ul className="text-sm text-yellow-600 mt-1">
                      {contentValidation.title.issues.map((issue, index) => (
                        <li key={index}>• {issue}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {!contentValidation.description.isValid && (
                  <div>
                    <p className="text-sm font-medium text-yellow-700">Description issues:</p>
                    <ul className="text-sm text-yellow-600 mt-1">
                      {contentValidation.description.issues.map((issue, index) => (
                        <li key={index}>• {issue}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Success State */}
      <AnimatePresence>
        {!isChecking && !shouldBlockSubmission() && formData.title && formData.description && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-green-50 border border-green-200 rounded-lg p-4"
          >
            <div className="flex items-center space-x-3">
              <CheckCircle className="w-5 h-5 text-green-600" />
              <div>
                <h4 className="font-medium text-green-800">
                  Content Validated Successfully
                </h4>
                <p className="text-sm text-green-700">
                  Your complaint content has been validated and is ready for submission.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Submission Block Warning */}
      <AnimatePresence>
        {shouldBlockSubmission() && !isSubmitting && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-red-50 border border-red-200 rounded-lg p-4"
          >
            <div className="flex items-center space-x-3">
              <XCircle className="w-5 h-5 text-red-600" />
              <div>
                <h4 className="font-medium text-red-800">
                  Submission Blocked
                </h4>
                <p className="text-sm text-red-700">
                  Please resolve the issues above before submitting your complaint.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FraudDetection;
