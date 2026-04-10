# Food Department Escalation System Testing Guide

## Overview
The escalation system automatically escalates food complaints through 4 levels of officers if work is not completed within specified time limits.

## Time Periods (For Testing)
- **Level 1**: 30 seconds
- **Level 2**: 45 seconds  
- **Level 3**: 60 seconds
- **Level 4**: 90 seconds

## Test Accounts

### Food Department Officers
1. **Level 1**: `foodofficer1@gmail.com` / `food@123` - Dr. Rajesh Kumar
2. **Level 2**: `foodofficer2@gmail.com` / `food@123` - Ms. Priya Sharma
3. **Level 3**: `foodofficer3@gmail.com` / `food@123` - Mr. Amit Singh
4. **Level 4**: `foodofficer4@gmail.com` / `food@123` - Dr. Sunita Verma

### Citizen Account
- `test@citizen.com` / `test123` - Test Citizen

## Testing Steps

### 1. Submit a Food Complaint
1. Login as a citizen (`test@citizen.com`)
2. Submit a new complaint
3. Select category: **Food**
4. Fill in all required details
5. Submit the complaint
6. **Note the complaint ID** - you'll need it for tracking

### 2. Test Escalation (Automatic)
1. **Don't login as any officer** - let the complaint escalate automatically
2. Wait 30 seconds - complaint should escalate to Level 2
3. Wait another 45 seconds - complaint should escalate to Level 3
4. Wait another 60 seconds - complaint should escalate to Level 4
5. Wait another 90 seconds - complaint reaches maximum level

### 3. Test Officer Work Management
1. Login as `foodofficer1@gmail.com` (Level 1)
2. You'll see the Officer Dashboard with assigned complaints
3. Click on a complaint to view details
4. Update work progress and add completed tasks
5. Mark as completed to stop escalation

### 4. Track Escalation Progress
1. Login as a citizen
2. Use "Track Complaints" feature
3. Enter the complaint ID
4. View escalation tracking information
5. See real-time countdown timer
6. View escalation history and timeline

## Features to Test

### ✅ Automatic Escalation
- Complaints automatically escalate when time expires
- Each level has different time limits
- Escalation history is maintained

### ✅ Officer Dashboard
- Officers see only their assigned complaints
- Real-time countdown timer
- Work progress updates
- Task completion tracking

### ✅ Escalation Tracking
- Real-time status updates
- Escalation history
- Timeline visualization
- Previous work preservation

### ✅ Work Progress
- Officers can update work progress
- Add/remove completed tasks
- Mark complaints as resolved
- Stop escalation by completing work

## Expected Behavior

### Level 1 (30 seconds)
- Complaint assigned to Dr. Rajesh Kumar
- Timer starts at 30 seconds
- If not completed, escalates to Level 2

### Level 2 (45 seconds)
- Complaint assigned to Ms. Priya Sharma
- Previous work is preserved
- Timer starts at 45 seconds
- If not completed, escalates to Level 3

### Level 3 (60 seconds)
- Complaint assigned to Mr. Amit Singh
- All previous work is preserved
- Timer starts at 60 seconds
- If not completed, escalates to Level 4

### Level 4 (90 seconds)
- Complaint assigned to Dr. Sunita Verma
- Final escalation level
- Timer starts at 90 seconds
- If not completed, status becomes "escalated-to-max"

## Troubleshooting

### Issue: Escalation not working
- Check browser console for errors
- Verify Firebase connection
- Ensure complaint category is "food"

### Issue: Timer not updating
- Refresh the page
- Check if JavaScript is enabled
- Verify real-time updates are working

### Issue: Officer not seeing complaints
- Verify officer is logged in with correct email
- Check if officer sector is "food"
- Ensure complaint is assigned to that officer

## Notes
- Escalation only works for food department complaints
- Time periods are shortened for testing (30-90 seconds)
- In production, these would be hours/days
- All escalation data is stored in Firestore
- Real-time updates work across multiple browser tabs
