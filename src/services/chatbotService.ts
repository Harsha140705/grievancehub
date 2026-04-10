export interface ChatMessage {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
  type: 'text' | 'quick_reply' | 'location_request';
  quickReplies?: string[];
}

export interface ChatResponse {
  message: string;
  quickReplies?: string[];
  type: 'text' | 'quick_reply' | 'location_request';
  action?: 'open_complaint_form' | 'show_categories' | 'location_detection';
}

class ChatbotService {
  private context: {
    lastIntent?: string;
    complaintCategory?: string;
    location?: string;
  } = {};

  async processMessage(userMessage: string): Promise<ChatResponse> {
    const message = userMessage.toLowerCase().trim();
    
    // Reset context if user starts a new conversation
    if (this.isGreeting(message)) {
      this.context = {};
      return {
        message: "Hello! I'm your government complaint assistant. I can help you with:\n\n• Filing new complaints\n• Checking complaint status\n• Understanding complaint categories\n• Location-based services\n• Direct complaint filing\n\nWhat would you like to do?",
        quickReplies: ['File a complaint', 'Direct complaint', 'Check status', 'View categories', 'Help'],
        type: 'quick_reply'
      };
    }

    // Handle complaint filing
    if (this.isComplaintIntent(message)) {
      this.context.lastIntent = 'file_complaint';
      return {
        message: "Great! Let's file a complaint. You can either:\n\n1. **Use the form** - Step-by-step guided process\n2. **Direct complaint** - Tell me your issue and I'll extract details\n\nWhich would you prefer?",
        quickReplies: ['Use form', 'Direct complaint', 'Back to main menu'],
        type: 'quick_reply',
        action: 'show_categories'
      };
    }

    // Handle direct complaint
    if (message.includes('direct complaint') || message.includes('tell you')) {
      this.context.lastIntent = 'direct_complaint';
      return {
        message: "Perfect! Please describe your complaint in detail. Include:\n\n• What's the issue?\n• Where is it located?\n• When did it start?\n• How does it affect you?\n\nI'll extract the details and help you submit it.",
        type: 'text',
        action: 'direct_complaint'
      };
    }

    // Handle direct complaint description (when user describes their issue)
    if (this.context.lastIntent === 'direct_complaint' && message.length > 20) {
      return {
        message: "Thank you for describing your issue. I'm analyzing your complaint details now...",
        type: 'text',
        action: 'process_direct_complaint'
      };
    }

    // Handle category selection
    if (this.context.lastIntent === 'file_complaint' && this.isCategorySelection(message)) {
      this.context.complaintCategory = this.extractCategory(message);
      return {
        message: `You've selected ${this.context.complaintCategory}. Would you like me to detect your current location automatically or would you prefer to enter it manually?`,
        quickReplies: ['Detect my location', 'Enter manually', 'Back to categories'],
        type: 'quick_reply',
        action: 'location_detection'
      };
    }

    // Handle location detection request
    if (message.includes('detect') || message.includes('location')) {
      return {
        message: "I'll help you detect your current location. This will help us route your complaint to the right department and officer. Please allow location access when prompted.",
        type: 'location_request',
        action: 'location_detection'
      };
    }

    // Handle status check
    if (this.isStatusCheck(message)) {
      return {
        message: "To check your complaint status, please provide your complaint ID or email address. You can find your complaint ID in the confirmation email we sent when you filed the complaint.",
        type: 'text'
      };
    }

    // Handle help request
    if (this.isHelpRequest(message)) {
      return {
        message: "Here's how I can help you:\n\n📝 **File a Complaint**: I'll guide you through the process step by step\n\n📊 **Check Status**: Track your existing complaints\n\n🗺️ **Location Services**: Automatic location detection for faster processing\n\n📋 **Categories**: Learn about different complaint types\n\n💡 **Tips**: Get advice on filing effective complaints\n\nWhat would you like to know more about?",
        quickReplies: ['File a complaint', 'Check status', 'View categories', 'Complaint tips'],
        type: 'quick_reply'
      };
    }

    // Handle complaint tips
    if (message.includes('tip') || message.includes('advice')) {
      return {
        message: "Here are some tips for filing effective complaints:\n\n✅ **Be Specific**: Include exact location, time, and details\n\n📸 **Add Evidence**: Photos and videos help a lot\n\n📍 **Location Accuracy**: Precise location helps faster resolution\n\n📝 **Clear Description**: Explain the issue clearly and concisely\n\n⏰ **Follow Up**: Check status regularly and respond to updates\n\nWould you like to file a complaint now?",
        quickReplies: ['File a complaint', 'Check status', 'Back to main menu'],
        type: 'quick_reply'
      };
    }

    // Handle category information
    if (this.isCategoryInfo(message)) {
      return {
        message: "Here are the main complaint categories:\n\n🍽️ **Food & Nutrition**: Food safety, PDS issues, mid-day meals\n\n📚 **Education**: School infrastructure, teacher shortage, scholarships\n\n🛣️ **Roads & Infrastructure**: Potholes, street lights, drainage\n\n⚡ **Electricity & Power**: Power outages, billing issues, connections\n\nWhich category interests you?",
        quickReplies: ['Food & Nutrition', 'Education', 'Roads & Infrastructure', 'Electricity & Power'],
        type: 'quick_reply'
      };
    }

    // Default response
    return {
      message: "I'm not sure I understood that. Would you like to:\n\n• File a new complaint\n• Check existing complaint status\n• Learn about complaint categories\n• Get help with filing complaints",
      quickReplies: ['File a complaint', 'Check status', 'View categories', 'Help'],
      type: 'quick_reply'
    };
  }

  private isGreeting(message: string): boolean {
    const greetings = ['hello', 'hi', 'hey', 'good morning', 'good afternoon', 'good evening', 'start', 'begin'];
    return greetings.some(greeting => message.includes(greeting));
  }

  private isComplaintIntent(message: string): boolean {
    const complaintKeywords = ['file', 'submit', 'register', 'new complaint', 'report', 'issue', 'problem'];
    return complaintKeywords.some(keyword => message.includes(keyword));
  }

  private isCategorySelection(message: string): boolean {
    const categories = ['food', 'nutrition', 'education', 'roads', 'infrastructure', 'electricity', 'power'];
    return categories.some(category => message.includes(category));
  }

  private extractCategory(message: string): string {
    if (message.includes('food') || message.includes('nutrition')) return 'Food & Nutrition';
    if (message.includes('education')) return 'Education';
    if (message.includes('roads') || message.includes('infrastructure')) return 'Roads & Infrastructure';
    if (message.includes('electricity') || message.includes('power')) return 'Electricity & Power';
    return 'General';
  }

  private isStatusCheck(message: string): boolean {
    const statusKeywords = ['status', 'check', 'track', 'update', 'progress'];
    return statusKeywords.some(keyword => message.includes(keyword));
  }

  private isHelpRequest(message: string): boolean {
    const helpKeywords = ['help', 'support', 'assist', 'guide', 'how'];
    return helpKeywords.some(keyword => message.includes(keyword));
  }

  private isCategoryInfo(message: string): boolean {
    const categoryKeywords = ['category', 'categories', 'types', 'what can', 'what issues'];
    return categoryKeywords.some(keyword => message.includes(keyword));
  }

  // Generate a unique message ID
  generateMessageId(): string {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Get complaint category suggestions based on location
  getLocationBasedSuggestions(city?: string, state?: string): string[] {
    const suggestions = [];
    
    if (city?.toLowerCase().includes('mumbai') || state?.toLowerCase().includes('maharashtra')) {
      suggestions.push('Roads & Infrastructure', 'Electricity & Power');
    } else if (city?.toLowerCase().includes('delhi')) {
      suggestions.push('Food & Nutrition', 'Education');
    } else {
      suggestions.push('Roads & Infrastructure', 'Food & Nutrition', 'Education', 'Electricity & Power');
    }
    
    return suggestions;
  }

  // Get estimated resolution time based on category
  getEstimatedResolutionTime(category: string): string {
    const estimates = {
      'Food & Nutrition': '3-5 working days',
      'Education': '5-7 working days',
      'Roads & Infrastructure': '7-10 working days',
      'Electricity & Power': '2-4 working days'
    };
    
    return estimates[category as keyof typeof estimates] || '5-7 working days';
  }
}

export const chatbotService = new ChatbotService();
