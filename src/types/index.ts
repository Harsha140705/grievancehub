export interface User {
  id: string;
  email: string;
  name: string;
  role: 'citizen' | 'officer' | 'admin';
  sector?: string;
  phone?: string;
  createdAt: Date;
  lastLogin?: Date;
}

export interface Complaint {
  id: string;
  title: string;
  description: string;
  category: string;
  subCategory: string;
  priority: 'low' | 'medium' | 'high';
  status: 'submitted' | 'assigned' | 'in-progress' | 'under-review' | 'resolved' | 'closed' | 'escalated-to-max';
  userId: string;
  assignedOfficer?: string;
  images?: string[];
  location?: {
    latitude: number;
    longitude: number;
    address: string;
    area?: string;
    city?: string;
    state?: string;
  };
  votes: string[];
  captchaToken?: string;
  duplicateChecked?: boolean;
  similarComplaints?: Array<{
    id: string;
    title: string;
    similarity: number;
    location: string;
  }>;
  createdAt: Date;
  updatedAt: Date;
  resolvedAt?: Date;
  escalationLevel: number;
  estimatedResolution?: Date;
  severity?: 'minor' | 'moderate' | 'major' | 'critical';
  affectedArea?: string;
  timeOfOccurrence?: string;
  frequency?: 'one-time' | 'occasional' | 'frequent' | 'continuous';
  escalationData?: {
    level: number;
    officerId: string;
    officerName: string;
    officerEmail: string;
    assignedAt: Date;
    deadline: Date;
    status: 'assigned' | 'in-progress' | 'completed' | 'escalated';
    workProgress: string;
    completedWork: string[];
  };
}

export interface ChatMessage {
  id: string;
  complaintId: string;
  senderId: string;
  senderName: string;
  senderRole: 'citizen' | 'officer' | 'admin';
  message: string;
  timestamp: Date;
  isRead: boolean;
}

export interface Feedback {
  id: string;
  complaintId: string;
  userId: string;
  rating: number;
  comment: string;
  createdAt: Date;
}

export const COMPLAINT_CATEGORIES = {
  food: {
    name: 'Food & Nutrition',
    icon: '🍽️',
    subCategories: ['Food Safety', 'PDS Issues', 'Mid-day Meals', 'Food Adulteration', 'Ration Card']
  },
  education: {
    name: 'Education',
    icon: '📚',
    subCategories: ['School Infrastructure', 'Teacher Shortage', 'Mid-day Meals', 'Scholarship Issues', 'Digital Learning']
  },
  roads: {
    name: 'Roads & Infrastructure',
    icon: '🛣️',
    subCategories: ['Potholes', 'Street Lights', 'Traffic Signals', 'Road Construction', 'Drainage']
  },
  electricity: {
    name: 'Electricity & Power',
    icon: '⚡',
    subCategories: ['Power Outage', 'Billing Issues', 'New Connection', 'Transformer Problems', 'Meter Reading']
  }
} as const;

// Predefined complaint titles for better categorization
export const COMPLAINT_TITLES = {
  food: {
    'Food Safety': [
      'Unhygienic food served in government canteen',
      'Expired food items in PDS shop',
      'Food poisoning from mid-day meals',
      'Contaminated food in school canteen',
      'Poor food quality in government facilities'
    ],
    'PDS Issues': [
      'Ration card not working',
      'PDS shop closed during working hours',
      'Incorrect quantity of ration provided',
      'Poor quality rice/wheat from PDS',
      'PDS shop demanding extra money'
    ],
    'Mid-day Meals': [
      'No mid-day meal provided in school',
      'Poor quality mid-day meal',
      'Insufficient quantity of mid-day meal',
      'Unhygienic cooking conditions',
      'Mid-day meal not served on time'
    ],
    'Food Adulteration': [
      'Adulterated milk in market',
      'Fake food products being sold',
      'Contaminated cooking oil',
      'Adulterated spices',
      'Unsafe food additives'
    ],
    'Ration Card': [
      'Ration card application pending',
      'Ration card details incorrect',
      'Ration card not linked to Aadhaar',
      'Ration card renewal issues',
      'Ration card lost/stolen'
    ]
  },
  education: {
    'School Infrastructure': [
      'Broken benches in classroom',
      'Leaking roof in school building',
      'No proper toilets in school',
      'Broken windows and doors',
      'No drinking water facility'
    ],
    'Teacher Shortage': [
      'No teacher for mathematics subject',
      'Teacher absent for long periods',
      'No substitute teacher provided',
      'Teacher not qualified for subject',
      'Multiple classes without teacher'
    ],
    'Mid-day Meals': [
      'No mid-day meal provided in school',
      'Poor quality mid-day meal',
      'Insufficient quantity of mid-day meal',
      'Unhygienic cooking conditions',
      'Mid-day meal not served on time'
    ],
    'Scholarship Issues': [
      'Scholarship amount not received',
      'Scholarship application rejected',
      'Scholarship documents missing',
      'Scholarship renewal pending',
      'Scholarship amount incorrect'
    ],
    'Digital Learning': [
      'No computer lab in school',
      'Internet not working in school',
      'No digital learning devices',
      'Smart board not functioning',
      'No online classes during holidays'
    ]
  },
  roads: {
    'Potholes': [
      'Large pothole on main road',
      'Multiple potholes on street',
      'Pothole causing traffic jam',
      'Pothole near school/hospital',
      'Pothole filled with water'
    ],
    'Street Lights': [
      'Street light not working',
      'Multiple street lights broken',
      'Street light flickering',
      'No street light in dark area',
      'Street light pole damaged'
    ],
    'Traffic Signals': [
      'Traffic signal not working',
      'Traffic signal timing incorrect',
      'Traffic signal damaged',
      'No traffic signal at busy intersection',
      'Traffic signal causing confusion'
    ],
    'Road Construction': [
      'Road construction work incomplete',
      'Construction material blocking road',
      'No proper diversion during construction',
      'Construction work causing noise pollution',
      'Construction debris not cleared'
    ],
    'Drainage': [
      'Drainage system blocked',
      'Water logging on road',
      'Drainage cover missing',
      'Drainage water overflowing',
      'Drainage system damaged'
    ]
  },
  electricity: {
    'Power Outage': [
      'Power cut for more than 2 hours',
      'Frequent power cuts in area',
      'Power cut during exam time',
      'Power cut affecting hospital',
      'Power cut in school area'
    ],
    'Billing Issues': [
      'Electricity bill amount incorrect',
      'Bill not received for months',
      'Bill payment not reflected',
      'Wrong meter reading in bill',
      'Bill amount unusually high'
    ],
    'New Connection': [
      'New electricity connection pending',
      'Connection application rejected',
      'Connection fee payment issues',
      'Meter installation delayed',
      'Connection documents missing'
    ],
    'Transformer Problems': [
      'Transformer making loud noise',
      'Transformer overheating',
      'Transformer not working',
      'Transformer maintenance overdue',
      'Transformer causing voltage fluctuations'
    ],
    'Meter Reading': [
      'Meter reading not done',
      'Wrong meter reading',
      'Meter not functioning properly',
      'Meter replacement needed',
      'Meter reading dispute'
    ]
  }
} as const;

// Predefined descriptions for better consistency
export const COMPLAINT_DESCRIPTIONS = {
  severity: ['Minor', 'Moderate', 'Major', 'Critical'],
  affectedArea: ['Individual', 'Family', 'Neighborhood', 'Community', 'City-wide'],
  timeOfOccurrence: ['Today', 'Yesterday', 'This week', 'Last week', 'This month', 'Ongoing issue'],
  frequency: ['One-time', 'Occasional', 'Frequent', 'Continuous'],
  urgency: ['Low', 'Medium', 'High', 'Emergency']
} as const;

// Common areas/cities for location dropdown
export const LOCATION_OPTIONS = {
  areas: [
    'Residential Area',
    'Commercial Area',
    'Industrial Area',
    'Educational Zone',
    'Hospital Zone',
    'Market Area',
    'Transport Hub',
    'Government Office Area',
    'Park/Recreation Area',
    'Slum Area',
    'Rural Area',
    'Suburban Area'
  ],
  cities: [
    'Mumbai',
    'Delhi',
    'Bangalore',
    'Hyderabad',
    'Chennai',
    'Kolkata',
    'Pune',
    'Ahmedabad',
    'Jaipur',
    'Lucknow',
    'Kanpur',
    'Nagpur',
    'Indore',
    'Thane',
    'Bhopal',
    'Visakhapatnam',
    'Pimpri-Chinchwad',
    'Patna',
    'Vadodara',
    'Ghaziabad'
  ],
  states: [
    'Maharashtra',
    'Delhi',
    'Karnataka',
    'Telangana',
    'Tamil Nadu',
    'West Bengal',
    'Gujarat',
    'Rajasthan',
    'Uttar Pradesh',
    'Madhya Pradesh',
    'Andhra Pradesh',
    'Bihar',
    'Kerala',
    'Odisha',
    'Punjab',
    'Haryana',
    'Jharkhand',
    'Chhattisgarh',
    'Assam',
    'Uttarakhand'
  ]
} as const;

export const GOVERNMENT_OFFICERS = [
  { email: 'foodofficer1@gmail.com', password: 'food@123', sector: 'food', name: 'Dr. Rajesh Kumar' },
  { email: 'foodofficer2@gmail.com', password: 'food@123', sector: 'food', name: 'Ms. Priya Sharma' },
  { email: 'foodofficer3@gmail.com', password: 'food@123', sector: 'food', name: 'Mr. Amit Singh' },
  { email: 'foodofficer4@gmail.com', password: 'food@123', sector: 'food', name: 'Dr. Sunita Verma' },
  { email: 'educationofficer1@gmail.com', password: 'education@123', sector: 'education', name: 'Prof. Vikram Gupta' },
  { email: 'educationofficer2@gmail.com', password: 'education@123', sector: 'education', name: 'Ms. Kavita Reddy' },
  { email: 'educationofficer3@gmail.com', password: 'education@123', sector: 'education', name: 'Dr. Harish Patel' },
  { email: 'educationofficer4@gmail.com', password: 'education@123', sector: 'education', name: 'Ms. Meera Joshi' },
  { email: 'roadsofficer1@gmail.com', password: 'roads@123', sector: 'roads', name: 'Eng. Suresh Yadav' },
  { email: 'roadsofficer2@gmail.com', password: 'roads@123', sector: 'roads', name: 'Ms. Anita Saxena' },
  { email: 'roadsofficer3@gmail.com', password: 'roads@123', sector: 'roads', name: 'Mr. Ravi Agarwal' },
  { email: 'roadsofficer4@gmail.com', password: 'roads@123', sector: 'roads', name: 'Eng. Deepika Singh' },
  { email: 'electricityofficer1@gmail.com', password: 'electricity@123', sector: 'electricity', name: 'Mr. Manoj Tiwari' },
  { email: 'electricityofficer2@gmail.com', password: 'electricity@123', sector: 'electricity', name: 'Ms. Ritu Agrawal' },
  { email: 'electricityofficer3@gmail.com', password: 'electricity@123', sector: 'electricity', name: 'Eng. Ashok Kumar' },
  { email: 'electricityofficer4@gmail.com', password: 'electricity@123', sector: 'electricity', name: 'Ms. Sonia Malhotra' }
];