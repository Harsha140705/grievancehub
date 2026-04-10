import { GoogleGenerativeAI } from '@google/generative-ai';

const GEMINI_API_KEY = 'AIzaSyCOrAb6AyN7HAY9h-7sDWL1xMrSTHB_gY4';
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

export interface DuplicateCheckResult {
  isDuplicate: boolean;
  confidence: number;
  similarComplaints: Array<{
    id: string;
    title: string;
    similarity: number;
    location: string;
    status: string;
    createdAt: string;
  }>;
  recommendation: string;
  shouldVote: boolean;
  mostSimilarComplaint?: {
    id: string;
    title: string;
    similarity: number;
  };
}

export interface SpamCheckResult {
  isSpam: boolean;
  confidence: number;
  reasons: string[];
  recommendation: string;
  inappropriateWords: string[];
  fraudIndicators: string[];
  shouldBlock: boolean;
}

export interface ChatbotEnhancement {
  intent: string;
  confidence: number;
  suggestedActions: string[];
  context: any;
}

class GeminiService {
  private model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

  async checkDuplicateComplaint(
    newComplaint: {
      title: string;
      description: string;
      category: string;
      location: string;
      severity: string;
      priority: string;
    },
    existingComplaints: Array<{
      id: string;
      title: string;
      description: string;
      category: string;
      location: string;
      status: string;
      createdAt: string;
      severity: string;
      priority: string;
    }>
  ): Promise<DuplicateCheckResult> {
    try {
      const prompt = `
        Analyze if this new complaint is a duplicate or very similar to existing complaints.
        
        NEW COMPLAINT:
        Title: ${newComplaint.title}
        Description: ${newComplaint.description}
        Category: ${newComplaint.category}
        Location: ${newComplaint.location}
        Severity: ${newComplaint.severity}
        Priority: ${newComplaint.priority}
        
        EXISTING COMPLAINTS (Last 30 days):
        ${existingComplaints.map(comp => `
          ID: ${comp.id}
          Title: ${comp.title}
          Description: ${comp.description}
          Category: ${comp.category}
          Location: ${comp.location}
          Status: ${comp.status}
          Created: ${comp.createdAt}
          Severity: ${comp.severity}
          Priority: ${comp.priority}
        `).join('\n')}
        
        Please analyze and return a JSON response with:
        {
          "isDuplicate": boolean,
          "confidence": number (0-1),
          "similarComplaints": [
            {
              "id": string,
              "title": string,
              "similarity": number (0-1),
              "location": string,
              "status": string,
              "createdAt": string
            }
          ],
          "recommendation": string,
          "shouldVote": boolean,
          "mostSimilarComplaint": {
            "id": string,
            "title": string,
            "similarity": number
          }
        }
        
        Consider:
        1. EXACT MATCH: Same title, description, location, and category
        2. HIGH SIMILARITY: 80%+ similarity in content and same location
        3. SAME ISSUE: Different wording but same underlying problem in same area
        4. RECENT COMPLAINTS: Within last 30 days are more relevant
        5. LOCATION PROXIMITY: Same street, area, or nearby locations
        6. If duplicate found, recommend voting for existing complaint instead
        7. Set shouldVote to true if similarity > 70%
      `;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      // Extract JSON from response
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      return {
        isDuplicate: false,
        confidence: 0,
        similarComplaints: [],
        recommendation: 'Unable to analyze duplicate status'
      };
    } catch (error) {
      console.error('Gemini duplicate check error:', error);
      return {
        isDuplicate: false,
        confidence: 0,
        similarComplaints: [],
        recommendation: 'Error analyzing duplicate status'
      };
    }
  }

  async checkSpamComplaint(
    complaint: {
      title: string;
      description: string;
      userEmail: string;
      userHistory: {
        totalComplaints: number;
        recentComplaints: number;
        avgComplaintsPerDay: number;
      };
    }
  ): Promise<SpamCheckResult> {
    try {
      const prompt = `
        Analyze if this complaint might be spam, inappropriate, or fraudulent.
        
        COMPLAINT:
        Title: ${complaint.title}
        Description: ${complaint.description}
        User Email: ${complaint.userEmail}
        User History:
        - Total complaints: ${complaint.userHistory.totalComplaints}
        - Recent complaints (last 7 days): ${complaint.userHistory.recentComplaints}
        - Average complaints per day: ${complaint.userHistory.avgComplaintsPerDay}
        
        Please analyze and return a JSON response with:
        {
          "isSpam": boolean,
          "confidence": number (0-1),
          "reasons": [string],
          "recommendation": string,
          "inappropriateWords": [string],
          "fraudIndicators": [string],
          "shouldBlock": boolean
        }
        
        Consider:
        1. INAPPROPRIATE CONTENT: Offensive, vulgar, or inappropriate language
        2. FRAUDULENT PATTERNS: Random words, gibberish, or nonsensical content
        3. EXCESSIVE FREQUENCY: Too many complaints in short time
        4. GENERIC CONTENT: Vague, non-specific, or copy-paste descriptions
        5. SUSPICIOUS PATTERNS: Automated or bot-like behavior
        6. IRRELEVANT CONTENT: Not related to government services
        7. Set shouldBlock to true if confidence > 80% or contains inappropriate words
      `;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      return {
        isSpam: false,
        confidence: 0,
        reasons: [],
        recommendation: 'Unable to analyze spam status'
      };
    } catch (error) {
      console.error('Gemini spam check error:', error);
      return {
        isSpam: false,
        confidence: 0,
        reasons: [],
        recommendation: 'Error analyzing spam status'
      };
    }
  }

  async validateComplaintContent(
    content: string,
    contentType: 'title' | 'description'
  ): Promise<{
    isValid: boolean;
    confidence: number;
    issues: string[];
    suggestions: string[];
    shouldBlock: boolean;
  }> {
    try {
      const prompt = `
        Validate this ${contentType} for a government complaint system.
        
        CONTENT: "${content}"
        
        Please analyze and return a JSON response with:
        {
          "isValid": boolean,
          "confidence": number (0-1),
          "issues": [string],
          "suggestions": [string],
          "shouldBlock": boolean
        }
        
        Consider:
        1. MINIMUM LENGTH: ${contentType === 'title' ? 'At least 5 characters' : 'At least 20 characters'}
        2. APPROPRIATE LANGUAGE: No offensive, vulgar, or inappropriate words
        3. RELEVANT CONTENT: Related to government services or public issues
        4. MEANINGFUL CONTENT: Not random words, gibberish, or nonsensical text
        5. SPECIFIC DETAILS: Clear and specific description of the issue
        6. PROFESSIONAL TONE: Suitable for government complaint system
        
        Set shouldBlock to true if:
        - Contains inappropriate language
        - Is too short or meaningless
        - Contains random characters or gibberish
        - Is completely irrelevant to government services
      `;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      return {
        isValid: true,
        confidence: 0,
        issues: [],
        suggestions: [],
        shouldBlock: false
      };
    } catch (error) {
      console.error('Gemini content validation error:', error);
      return {
        isValid: true,
        confidence: 0,
        issues: [],
        suggestions: [],
        shouldBlock: false
      };
    }
  }

  async enhanceChatbotResponse(
    userMessage: string,
    conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }>,
    userContext: {
      location?: string;
      previousComplaints?: number;
      userRole?: string;
    }
  ): Promise<ChatbotEnhancement> {
    try {
      const prompt = `
        Enhance the chatbot response for this user message.
        
        USER MESSAGE: "${userMessage}"
        
        CONVERSATION HISTORY:
        ${conversationHistory.map(msg => `${msg.role}: ${msg.content}`).join('\n')}
        
        USER CONTEXT:
        - Location: ${userContext.location || 'Unknown'}
        - Previous complaints: ${userContext.previousComplaints || 0}
        - User role: ${userContext.userRole || 'citizen'}
        
        Please analyze and return a JSON response with:
        {
          "intent": string (e.g., "file_complaint", "check_status", "get_help", "location_detection"),
          "confidence": number (0-1),
          "suggestedActions": [string],
          "context": {
            "category": string,
            "priority": string,
            "locationBased": boolean,
            "requiresFollowUp": boolean
          }
        }
        
        Consider:
        1. User intent and context
        2. Location-based suggestions
        3. User history and preferences
        4. Appropriate next actions
        5. Government service categories
      `;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      return {
        intent: 'general',
        confidence: 0,
        suggestedActions: [],
        context: {}
      };
    } catch (error) {
      console.error('Gemini chatbot enhancement error:', error);
      return {
        intent: 'general',
        confidence: 0,
        suggestedActions: [],
        context: {}
      };
    }
  }

  async generateComplaintId(
    complaint: {
      title: string;
      category: string;
      location: string;
      timestamp: Date;
    }
  ): Promise<string> {
    try {
      const prompt = `
        Generate a unique, human-readable complaint ID based on this information:
        
        Title: ${complaint.title}
        Category: ${complaint.category}
        Location: ${complaint.location}
        Timestamp: ${complaint.timestamp.toISOString()}
        
        Format: [CATEGORY]-[LOCATION]-[YEAR]-[SEQUENTIAL]
        Example: ROADS-MUMBAI-2024-001
        
        Return only the ID, no additional text.
      `;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const id = response.text().trim();
      
      return id || `COMP-${Date.now()}`;
    } catch (error) {
      console.error('Gemini ID generation error:', error);
      return `COMP-${Date.now()}`;
    }
  }

  async analyzeComplaintSentiment(
    complaint: {
      title: string;
      description: string;
    }
  ): Promise<{
    sentiment: 'positive' | 'negative' | 'neutral';
    urgency: 'low' | 'medium' | 'high';
    emotion: string;
  }> {
    try {
      const prompt = `
        Analyze the sentiment and urgency of this complaint:
        
        Title: ${complaint.title}
        Description: ${complaint.description}
        
        Return JSON:
        {
          "sentiment": "positive|negative|neutral",
          "urgency": "low|medium|high",
          "emotion": "string describing the emotional tone"
        }
      `;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      return {
        sentiment: 'neutral',
        urgency: 'medium',
        emotion: 'neutral'
      };
    } catch (error) {
      console.error('Gemini sentiment analysis error:', error);
      return {
        sentiment: 'neutral',
        urgency: 'medium',
        emotion: 'neutral'
      };
    }
  }

  async extractComplaintDetails(complaintText: string): Promise<{
    title: string;
    description: string;
    category: string;
    confidence: number;
  }> {
    try {
      const prompt = `
        Extract complaint details from this text and return JSON:
        "${complaintText}"
        
        Return:
        {
          "title": "Brief title",
          "description": "Full description",
          "category": "food|education|roads|electricity",
          "confidence": 0.0-1.0
        }
      `;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      return {
        title: 'General Complaint',
        description: complaintText,
        category: 'general',
        confidence: 0.5
      };
    } catch (error) {
      console.error('Gemini complaint extraction error:', error);
      return {
        title: 'General Complaint',
        description: complaintText,
        category: 'general',
        confidence: 0.5
      };
    }
  }
}

export const geminiService = new GeminiService();
