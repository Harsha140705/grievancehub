# Firebase Index Setup Guide

## Current Issue
The application is showing a Firebase index error:
```
FirebaseError: [code=failed-precondition]: The query requires an index.
```

## Quick Fix (Applied)
I've temporarily removed the `orderBy` clause from the queries to avoid the composite index requirement. This will resolve the immediate error.

## Permanent Solution (Optional)
If you want to keep the sorting functionality, you can create the required composite index:

### Method 1: Click the Link in Console
1. Open your browser's developer console
2. Look for the error message with a link like:
   ```
   https://console.firebase.google.com/v1/r/project/complainit-bc3e0/firestore/indexes?create_composite=...
   ```
3. Click on that link
4. It will take you directly to Firebase Console with the index pre-configured
5. Click "Create Index"

### Method 2: Manual Setup
1. Go to [Firebase Console](https://console.firebase.google.com)
2. Select your project: `complainit-bc3e0`
3. Go to Firestore Database → Indexes
4. Click "Create Index"
5. Set up the following composite index:
   - **Collection ID**: `complaints`
   - **Fields**:
     - `category` (Ascending)
     - `updatedAt` (Descending)
   - **Query scope**: Collection

## Current Status
✅ **Fixed**: Removed `orderBy` to avoid index requirement
✅ **Fixed**: Changed `toast.warning` to `toast.error`
✅ **Fixed**: Restarted development server

## Testing
The escalation system should now work without Firebase index errors. You can test:

1. **Submit a food complaint** using `test@citizen.com` / `test123`
2. **Login as food officers** using the test accounts
3. **Watch automatic escalation** (30s, 45s, 60s, 90s intervals)
4. **Track complaints** using the complaint ID

## Notes
- The complaints will still be displayed, just not sorted by date
- If you want date sorting back, follow the index setup steps above
- The escalation system functionality is not affected by this change
