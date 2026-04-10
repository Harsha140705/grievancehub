// Test accounts for development and testing purposes
export const TEST_ACCOUNTS = {
  // Regular citizen accounts
  citizen1: {
    email: 'test@citizen.com',
    password: 'test123',
    name: 'Test Citizen'
  },
  citizen2: {
    email: 'user@example.com',
    password: 'password123',
    name: 'John Doe'
  },
  
  // Government officer accounts (these will be auto-created)
  foodOfficer1: {
    email: 'foodofficer1@gmail.com',
    password: 'food@123',
    name: 'Dr. Rajesh Kumar',
    sector: 'food'
  },
  foodOfficer2: {
    email: 'foodofficer2@gmail.com',
    password: 'food@123',
    name: 'Ms. Priya Sharma',
    sector: 'food'
  },
  foodOfficer3: {
    email: 'foodofficer3@gmail.com',
    password: 'food@123',
    name: 'Mr. Amit Singh',
    sector: 'food'
  },
  foodOfficer4: {
    email: 'foodofficer4@gmail.com',
    password: 'food@123',
    name: 'Dr. Sunita Verma',
    sector: 'food'
  },
  educationOfficer: {
    email: 'educationofficer1@gmail.com',
    password: 'education@123',
    name: 'Prof. Vikram Gupta',
    sector: 'education'
  },
  roadsOfficer: {
    email: 'roadsofficer1@gmail.com',
    password: 'roads@123',
    name: 'Eng. Suresh Yadav',
    sector: 'roads'
  },
  electricityOfficer: {
    email: 'electricityofficer1@gmail.com',
    password: 'electricity@123',
    name: 'Mr. Manoj Tiwari',
    sector: 'electricity'
  }
};

// Helper function to get test account info
export const getTestAccount = (type: keyof typeof TEST_ACCOUNTS) => {
  return TEST_ACCOUNTS[type];
};

// Display test accounts info in console for development
export const logTestAccounts = () => {
  console.log('🧪 Test Accounts Available:');
  console.log('📋 Citizen Accounts:');
  Object.entries(TEST_ACCOUNTS).forEach(([key, account]) => {
    if (!account.sector) {
      console.log(`   ${key}: ${account.email} / ${account.password}`);
    }
  });
  console.log('👨‍💼 Government Officer Accounts:');
  Object.entries(TEST_ACCOUNTS).forEach(([key, account]) => {
    if (account.sector) {
      console.log(`   ${key}: ${account.email} / ${account.password} (${account.sector})`);
    }
  });
};
