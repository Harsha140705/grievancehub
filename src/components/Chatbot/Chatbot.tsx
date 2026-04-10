import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MessageCircle, 
  X, 
  Send, 
  MapPin, 
  Mic, 
  MicOff,
  Navigation,
  FileText,
  HelpCircle,
  Clock
} from 'lucide-react';
import { chatbotService, ChatMessage, ChatResponse } from '../../services/chatbotService';
import { locationService, LocationData } from '../../services/locationService';
import { geminiService, ChatbotEnhancement } from '../../services/geminiService';
import toast from 'react-hot-toast';

interface ChatbotProps {
  onOpenComplaintForm?: () => void;
  onLocationDetected?: (location: LocationData) => void;
  onDirectComplaint?: (complaintData: {
    title: string;
    description: string;
    category: string;
    location: string;
  }) => void;
}

const Chatbot: React.FC<ChatbotProps> = ({ onOpenComplaintForm, onLocationDetected, onDirectComplaint }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [geminiEnhancement, setGeminiEnhancement] = useState<ChatbotEnhancement | null>(null);
  const [conversationHistory, setConversationHistory] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Initialize with welcome message
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      handleWelcomeMessage();
    }
  }, [isOpen]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleWelcomeMessage = async () => {
    const response = await chatbotService.processMessage('hello');
    addBotMessage(response.message, response.quickReplies);
  };

  const addUserMessage = (text: string) => {
    const message: ChatMessage = {
      id: chatbotService.generateMessageId(),
      text,
      isUser: true,
      timestamp: new Date(),
      type: 'text'
    };
    setMessages(prev => [...prev, message]);
  };

  const addBotMessage = (text: string, quickReplies?: string[]) => {
    const message: ChatMessage = {
      id: chatbotService.generateMessageId(),
      text,
      isUser: false,
      timestamp: new Date(),
      type: quickReplies ? 'quick_reply' : 'text',
      quickReplies
    };
    setMessages(prev => [...prev, message]);
  };

  const handleSendMessage = async (text: string) => {
    if (!text.trim()) return;

    addUserMessage(text);
    setInputValue('');
    setIsTyping(true);

    try {
      // Update conversation history
      const updatedHistory = [...conversationHistory, { role: 'user', content: text }];
      setConversationHistory(updatedHistory);

      // Get basic chatbot response
      const response = await chatbotService.processMessage(text);
      
      // Enhance with Gemini AI
      const enhancement = await geminiService.enhanceChatbotResponse(
        text,
        updatedHistory,
        {
          location: 'Unknown', // You can get this from context
          previousComplaints: 0, // You can get this from user data
          userRole: 'citizen'
        }
      );
      
      setGeminiEnhancement(enhancement);
      
      // Handle special actions
      if (response.action === 'open_complaint_form' && onOpenComplaintForm) {
        onOpenComplaintForm();
      } else if (response.action === 'location_detection') {
        handleLocationDetection();
      } else if (response.action === 'process_direct_complaint') {
        handleDirectComplaint(text);
      }

      // Add bot response with enhancement
      setTimeout(() => {
        const enhancedMessage = enhancement.suggestedActions.length > 0 
          ? `${response.message}\n\n💡 **AI Suggestions:**\n${enhancement.suggestedActions.map(action => `• ${action}`).join('\n')}`
          : response.message;
        
        addBotMessage(enhancedMessage, response.quickReplies);
        setIsTyping(false);
        
        // Update conversation history with bot response
        setConversationHistory(prev => [...prev, { role: 'assistant', content: enhancedMessage }]);
      }, 1000);
    } catch (error) {
      console.error('Chatbot error:', error);
      addBotMessage('Sorry, I encountered an error. Please try again.');
      setIsTyping(false);
    }
  };

  const handleLocationDetection = async () => {
    try {
      toast.loading('Detecting your location...');
      const location = await locationService.getCurrentLocation();
      
      addBotMessage(
        `📍 Location detected: ${location.formattedAddress}\n\nThis will help us route your complaint to the right department. Would you like to proceed with filing a complaint?`,
        ['Yes, file complaint', 'No, thanks', 'Change location']
      );

      if (onLocationDetected) {
        onLocationDetected(location);
      }
      
      toast.dismiss();
      toast.success('Location detected successfully!');
    } catch (error) {
      toast.dismiss();
      toast.error('Failed to detect location. Please enter manually.');
      addBotMessage(
        'I couldn\'t detect your location automatically. You can enter your address manually when filing the complaint.',
        ['File complaint anyway', 'Try again', 'Back to main menu']
      );
    }
  };

  const handleQuickReply = (reply: string) => {
    handleSendMessage(reply);
  };

  const handleDirectComplaint = async (complaintText: string) => {
    try {
      const complaintData = await geminiService.extractComplaintDetails(complaintText);
      
      if (onDirectComplaint) {
        onDirectComplaint(complaintData);
        addBotMessage('I\'ve extracted your complaint details. Please review and submit.', ['Submit Complaint', 'Edit Details']);
      }
    } catch (error) {
      console.error('Direct complaint extraction failed:', error);
      addBotMessage('I couldn\'t extract complaint details. Please use the complaint form instead.');
    }
  };

  const handleVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window)) {
      toast.error('Voice input is not supported in this browser');
      return;
    }

    setIsListening(true);
    const recognition = new (window as any).webkitSpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInputValue(transcript);
      setIsListening(false);
    };

    recognition.onerror = () => {
      setIsListening(false);
      toast.error('Voice recognition failed');
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <>
      {/* Chatbot Toggle Button */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 transition-colors z-50 flex items-center justify-center"
      >
        {isOpen ? <X size={24} /> : <MessageCircle size={24} />}
      </motion.button>

      {/* Chatbot Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-24 right-6 w-96 h-[500px] bg-white rounded-2xl shadow-2xl border border-gray-200 z-40 flex flex-col"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 rounded-t-2xl">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                  <Navigation size={20} />
                </div>
                <div>
                  <h3 className="font-semibold">Government Assistant</h3>
                  <p className="text-sm text-blue-100">Ask me anything about complaints</p>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${message.isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] p-3 rounded-2xl ${
                      message.isUser
                        ? 'bg-blue-600 text-white rounded-br-md'
                        : 'bg-gray-100 text-gray-800 rounded-bl-md'
                    }`}
                  >
                    <div className="whitespace-pre-wrap text-sm">{message.text}</div>
                    <div className={`text-xs mt-1 ${message.isUser ? 'text-blue-100' : 'text-gray-500'}`}>
                      {formatTime(message.timestamp)}
                    </div>
                  </div>
                </motion.div>
              ))}

              {/* Quick Replies */}
              {messages.length > 0 && messages[messages.length - 1].quickReplies && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-wrap gap-2"
                >
                  {messages[messages.length - 1].quickReplies?.map((reply, index) => (
                    <button
                      key={index}
                      onClick={() => handleQuickReply(reply)}
                      className="px-3 py-2 bg-blue-100 text-blue-700 rounded-full text-sm hover:bg-blue-200 transition-colors"
                    >
                      {reply}
                    </button>
                  ))}
                </motion.div>
              )}

              {/* Typing Indicator */}
              {isTyping && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex justify-start"
                >
                  <div className="bg-gray-100 text-gray-800 rounded-2xl rounded-bl-md p-3">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    </div>
                  </div>
                </motion.div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 border-t border-gray-200">
              <div className="flex items-center space-x-2">
                <div className="flex-1 relative">
                  <input
                    ref={inputRef}
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage(inputValue)}
                    placeholder="Type your message..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    disabled={isTyping}
                  />
                </div>
                
                <button
                  onClick={handleVoiceInput}
                  disabled={isListening || isTyping}
                  className={`p-2 rounded-full transition-colors ${
                    isListening
                      ? 'bg-red-500 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {isListening ? <MicOff size={20} /> : <Mic size={20} />}
                </button>
                
                <button
                  onClick={() => handleSendMessage(inputValue)}
                  disabled={!inputValue.trim() || isTyping}
                  className="p-2 bg-blue-600 text-white rounded-full hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Send size={20} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Chatbot;
