# GrievanceHub From-Scratch Build Master Prompt

Copy and paste this entire markdown file as a prompt to instruct an AI assistant to build the entire GrievanceHub full-stack application (React frontend, Spring Boot backend, and PostgreSQL database) from scratch.

---

## 🚀 PROMPT START

You are an expert full-stack developer specializing in **React 18 + TypeScript + Vite + Tailwind CSS + Framer Motion** (Frontend) and **Java Spring Boot 3.x + Spring Security + JPA + PostgreSQL** (Backend). Your task is to build **GrievanceHub**—a secure, citizen-centric grievance redressal portal aligned with Sustainable Development Goal 16 (Peace, Justice, and Strong Institutions)—from scratch.

Below are the comprehensive technical requirements, database models, frontend component layouts, API specifications, and a step-by-step implementation roadmap. Build this system incrementally, ensuring all components are polished and secure.

---

## 🏛️ System Architecture Overview

The system consists of three main blocks:
1.  **Frontend Single Page Application (SPA)**: Built with React, Vite, Tailwind CSS, Lucide icons, Framer Motion, and Axios. It features role-based access for Citizens, Government Officers, and Admins.
2.  **Spring Boot REST API**: Acts as the single backend controller, handling database requests, business rules, background processes, security validation, and proxying external APIs.
3.  **PostgreSQL Database**: Stores structured users, complaints, media files, voting records, and escalation audit histories.

```
React Frontend SPA <---[ HTTPS REST + JWT ]---> Spring Boot API Gateway
                                                      |
                                                      +---> PostgreSQL Database
                                                      |
                                                      +---> Google Gemini API (AI Check/Chat)
                                                      +---> Cloudinary API (Media Store)
                                                      +---> Google Geocoding (Geo Maps)
```

---

## 🗄️ Database Schema Design (PostgreSQL 16+)

Define and execute the following relational tables and indexes:

```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Users Table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    role VARCHAR(20) NOT NULL CHECK (role IN ('citizen', 'officer', 'admin')),
    sector VARCHAR(50) CHECK (sector IN ('food', 'education', 'roads', 'electricity')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Complaints Table
CREATE TABLE complaints (
    id VARCHAR(50) PRIMARY KEY, -- Generated formatted ID (e.g. FOOD-DELHI-2026-001)
    citizen_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(50) NOT NULL,
    sub_category VARCHAR(100) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'assigned', 'in-progress', 'resolved', 'escalated', 'escalated-to-max')),
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('minor', 'moderate', 'major', 'critical')),
    urgency VARCHAR(20) NOT NULL CHECK (urgency IN ('low', 'medium', 'high', 'emergency')),
    affected_area VARCHAR(100) NOT NULL,
    time_of_occurrence TIMESTAMP WITH TIME ZONE NOT NULL,
    frequency VARCHAR(30) NOT NULL,
    address VARCHAR(255) NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    area VARCHAR(100),
    city VARCHAR(100),
    state VARCHAR(100),
    assigned_officer_id UUID REFERENCES users(id) ON DELETE SET NULL,
    escalation_level INTEGER DEFAULT 1 CHECK (escalation_level BETWEEN 1 AND 4),
    escalation_deadline TIMESTAMP WITH TIME ZONE,
    current_work_progress TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP WITH TIME ZONE
);

-- 3. Media Attachments Table
CREATE TABLE complaint_media (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    complaint_id VARCHAR(50) NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    url VARCHAR(255) NOT NULL,
    public_id VARCHAR(100),
    file_type VARCHAR(20) NOT NULL CHECK (file_type IN ('image', 'video')),
    size_bytes BIGINT NOT NULL,
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Escalation History logs
CREATE TABLE escalation_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    complaint_id VARCHAR(50) NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    from_level INTEGER NOT NULL,
    to_level INTEGER NOT NULL,
    from_officer_id UUID REFERENCES users(id) ON DELETE SET NULL,
    to_officer_id UUID REFERENCES users(id) ON DELETE SET NULL,
    reason TEXT NOT NULL,
    escalated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    preserved_work_log JSONB -- JSON structure capturing completed sub-tasks
);

-- 5. Citizen Voting Table
CREATE TABLE complaint_votes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    complaint_id VARCHAR(50) NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    citizen_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    voted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_complaint_citizen_vote UNIQUE (complaint_id, citizen_id)
);

-- Indexes for performance
CREATE INDEX idx_complaints_geo ON complaints(latitude, longitude);
CREATE INDEX idx_complaints_status_deadline ON complaints(status, escalation_deadline) WHERE status IN ('submitted', 'assigned', 'in-progress');
```

---

## 🔌 API Endpoints & Request/Response Contracts

All API controllers use route prefix `/api/v1` and enforce method-level role authorization (`@PreAuthorize`).

### 1. Security & Authentication (`/auth`)
*   `POST /auth/signup`: Accepts JSON `name`, `email`, `password`, `phone`, `role`, `sector`. Validates inputs (strong passwords: uppercase, number, symbol; role matching).
*   `POST /auth/login`: Validates password matching, returns JWT token with subject (user ID), role, name, and email claims.

### 2. Grievance Management (`/complaints`)
*   `POST /complaints` (Citizen): Creates complaint record. Undergoes backend duplicate check and spam validation. Generates formatted ID: `[CATEGORY]-[CITY]-[YEAR]-[3-DIGIT-SEQUENCE]`.
*   `GET /complaints` (Public/Auth): Returns pageable, searchable records. Parameters: `page`, `size`, `sortBy`, `sortOrder`, `category`, `status`, `query` (filters title/description).
*   `GET /complaints/{id}`: Returns complete complaint details, image/video URLs, voting metrics, and escalation timelines.
*   `POST /complaints/{id}/vote` (Citizen): Upvotes an open complaint. Fails if user has already upvoted this complaint.

### 3. Officer Task Dashboard (`/officer`)
*   `GET /officer/complaints` (Officer): Returns issues assigned to the logged-in officer's ID.
*   `PUT /officer/complaints/{id}/progress` (Officer): Updates progress string and appends completed checklist tasks.
*   `POST /officer/complaints/{id}/resolve` (Officer): Resolves complaint, setting status to `resolved` and stopping the escalation timer.

### 4. AI & Media Utils (`/ai` & `/media`)
*   `POST /ai/chatbot`: Acts as chatbot assistant proxy, communicating contextually with Gemini.
*   `POST /ai/validate-content`: Performs real-time content checking (detects gibberish, swearing, non-government-relevant text).
*   `GET /media/signature`: Generates pre-signed tokens for client-to-Cloudinary media uploads, keeping API credentials secure.

---

## ⚙️ Core Service Implementations

1.  **Scheduled Escalation Engine**:
    *   Create a `@Scheduled(fixedDelay = 10000)` process checking complaints with status `assigned` or `in-progress` for the `food` category.
    *   If current timestamp > `escalation_deadline` and status is not resolved:
        *   Retrieve next designated officer in levels (Level 1: Dr. Rajesh Kumar, Level 2: Ms. Priya Sharma, Level 3: Mr. Amit Singh, Level 4: Dr. Sunita Verma).
        *   If no officer exists (exceeded Level 4), set status to `escalated-to-max`.
        *   Otherwise, update `assigned_officer_id`, increment `escalation_level`, set a new deadline (L1: 30s, L2: 45s, L3: 60s, L4: 90s), and log history to `escalation_history`.
2.  **Google Gemini AI Interface**:
    *   Securely connects to `https://generativelanguage.googleapis.com` via `WebClient` to analyze spam index, duplicate percentage, and conversational chat helper answers.
3.  **Spring Security Configuration**:
    *   Sets up stateless JWT token authentication with a custom request filter.

---

## 🎨 Frontend Component Requirements

Build a responsive, modern single-page dashboard app using **Tailwind CSS & Framer Motion**.

### 1. Registration & Auth Portal (`/auth`)
*   Includes toggle modes between Login and Signup.
*   Inputs: email, password, full name, phone number, role type selection dropdown (Citizen, Government Officer, Admin), and sector dropdown (if Officer).
*   Real-time validations (Zod schemas mapped to inputs) highlighting incorrect inputs with red borders and animations.

### 2. Citizen Dashboard & Complaint submission Form (`/` & `/complaint`)
*   **Wizard Layout**:
    *   *Step 1: Category Selection*: Category and Subcategory dropdowns.
    *   *Step 2: Grievance Details*: Inputs for title (min 5 chars), description (min 20 chars), severity level, affected area, and urgency indicators. Debounces content checking to `/api/v1/ai/validate-content` and warns users of random words or offensive language.
    *   *Step 3: Upload Evidence*: Drop zone supporting images/videos, verifying size boundaries (5MB image, 15MB video). Obtains backend pre-signed Cloudinary token and uploads assets directly.
    *   *Step 4: Location Pin*: Captures coordinates and reverse-geocodes to a human-readable address.
    *   *Step 5: Security & Preview*: Captcha check, layout review, and final submit trigger.
*   **Duplicate Detection Warning**: Shows modal recommending upvoting if a similar issue exists nearby.

### 3. Public Complaint List & Status Tracking (`/complaints`)
*   Displays global feed with search, category filtering, and cards containing real-time status tags, location badges, and upvote button metrics.
*   Clicking a card opens the detail view showing the **Escalation Timeline** (Level 1 to Level 4) with countdown timer, active officer profile, and work checklist logs.

### 4. Government Officer Dashboard (`/officer`)
*   Lists issues assigned to the logged-in officer.
*   Provides text input for work updates, checklist item addition controls, a resolve button, and a real-time ticking countdown timer showing time left before automatic escalation.

---

## 🚀 Execution Steps

Build the application incrementally according to the following plan:

### Step 1: Database Initialization
Create `schema.sql` file and setup database connections.

### Step 2: Spring Boot Configuration & Security
Initialize Spring Boot with JWT authentication handlers, Spring Security Filters, Cors parameters, and JPA repositories.

### Step 3: Core API Services
Write services for `GeminiService` (webclient calls), `CloudinaryService` (presigned signature tokens), `EscalationService` (transfers and logging), and the `EscalationScheduler`.

### Step 4: Endpoint Controllers
Build REST Controllers exposing `/auth`, `/complaints`, `/officer`, `/ai`, and `/media` APIs.

### Step 5: Frontend Shell & Routing
Set up the React application using Vite, configuring react-router-dom routes, Tailwind styling, and standard component shells.

### Step 6: Form and Auth Validation Screens
Build Login/Signup and Complaint Wizard UI components with Zod validation integrations.

### Step 7: Dashboard Views & Integration
Build the Citizen feed, Officer lists, and Timeline components, connecting all actions to backend API controllers via Axios.

Please begin with **Step 1** by generating the complete database initialization SQL scripts.

## 🚀 PROMPT END
