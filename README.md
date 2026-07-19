# GrievanceHub

A secure citizen grievance redressal portal aligned with **SDG 16: Peace, Justice, and Strong Institutions**. This platform enables citizens to file complaints, track their status, and receive automated escalations for unresolved issues.

## Features

- **User Management**: Multi-role system (Citizen, Officer, Admin) with sector-based assignments
- **Complaint Filing**: Structured complaint submission with categories (Food, Education, Roads, Electricity)
- **Smart ID Generation**: Formatted complaint IDs (e.g., `FOOD-DELHI-2026-001`)
- **Automated Escalation**: Time-based escalation system for overdue complaints
- **JWT Authentication**: Secure token-based authentication with role-based access control
- **AI Integration**: Google Gemini integration for intelligent complaint analysis
- **Media Upload**: Cloudinary integration for complaint evidence/images
- **Real-time Tracking**: Live status updates and complaint history
- **Geocoding**: Location-based complaint routing

## Tech Stack

### Backend
- **Framework**: Spring Boot 3.3.5 (Java 17)
- **Database**: PostgreSQL 16
- **ORM**: Hibernate/JPA
- **Security**: Spring Security with JWT
- **Build Tool**: Maven
- **AI**: Google Gemini API
- **Media**: Cloudinary

### Frontend
- **Framework**: React 19 + TypeScript
- **Build Tool**: Vite
- **Styling**: TailwindCSS
- **Routing**: React Router DOM
- **Forms**: React Hook Form + Zod validation
- **HTTP Client**: Axios
- **Icons**: Lucide React
- **Animations**: Framer Motion

### Infrastructure
- **Containerization**: Docker & Docker Compose
- **Database**: PostgreSQL in Docker container

## Prerequisites

- **Java**: JDK 17 or higher
- **Node.js**: v18 or higher
- **Docker**: Desktop installed and running
- **Maven**: Included (via mvnw wrapper)
- **Git**: For version control

## Installation

### 1. Clone the Repository
```bash
git clone <repository-url>
cd "complaint system"
```

### 2. Database Setup
Start PostgreSQL using Docker Compose:
```bash
cd database
docker-compose up -d
```

The database will be available at `localhost:5433` with:
- Database: `grievancehub`
- User: `grievancehub`
- Password: `grievancehub_dev`

### 3. Backend Configuration
The backend is pre-configured in `backend/src/main/resources/application.properties`. No additional setup needed for local development.

### 4. Frontend Configuration
The frontend uses the environment file `frontend/.env`:
```env
VITE_API_BASE_URL=http://localhost:8080/api
```

### 5. Install Dependencies
```bash
# Frontend dependencies
cd frontend
npm install
```

## Running the Project

### Start All Services

#### Option 1: Manual Start (Recommended for Development)
```bash
# Terminal 1 - Start Database
cd database
docker-compose up -d

# Terminal 2 - Start Backend
cd backend
.\mvnw.cmd spring-boot:run

# Terminal 3 - Start Frontend
cd frontend
npm run dev
```

#### Option 2: Using the provided setup
The project can be started as shown in the initial setup:
- Database runs on Docker
- Backend runs on port 8080
- Frontend runs on port 5173

### Access Points
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8080/api
- **Database**: localhost:5433

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login (returns JWT token)

### Complaints
- `GET /api/complaints` - List all complaints (filtered by role)
- `POST /api/complaints` - Create new complaint
- `GET /api/complaints/{id}` - Get complaint details
- `PUT /api/complaints/{id}` - Update complaint
- `PATCH /api/complaints/{id}/status` - Update complaint status
- `GET /api/complaints/my` - Get current user's complaints

### AI Analysis
- `POST /api/ai/analyze` - Analyze complaint using AI

### Media
- `POST /api/media/upload` - Upload media files

### Health
- `GET /api/health` - Health check endpoint

## Database Schema

### Core Tables
- **users**: User accounts with roles (citizen, officer, admin) and sector assignments
- **complaints**: Complaint records with status, priority, and escalation levels
- **complaint_id_sequences**: Sequence registry for formatted ID generation
- **complaint_media**: Media attachments for complaints
- **escalation_history**: Track complaint escalations over time

### User Roles
- **Citizen**: Can file and track complaints
- **Officer**: Can view and resolve complaints in their assigned sector
- **Admin**: Full system access and user management

### Complaint Categories
- Food
- Education
- Roads
- Electricity

### Escalation Levels
- Level 1: Initial assignment (30 seconds for demo)
- Level 2: First escalation (45 seconds for demo)
- Level 3: Second escalation (60 seconds for demo)
- Level 4: Final escalation (90 seconds for demo)

## Environment Variables

### Backend (application.properties)
- `spring.datasource.url` - Database connection URL
- `spring.datasource.username` - Database username
- `spring.datasource.password` - Database password
- `app.jwt.secret` - JWT secret key
- `app.jwt.expiration-ms` - JWT token expiration time
- `app.gemini.api-key` - Google Gemini API key (optional)
- `app.cloudinary.cloud-name` - Cloudinary cloud name (optional)
- `app.cloudinary.api-key` - Cloudinary API key (optional)
- `app.cloudinary.api-secret` - Cloudinary API secret (optional)

### Frontend (.env)
- `VITE_API_BASE_URL` - Backend API base URL

## Project Structure

```
complaint system/
├── backend/                    # Spring Boot backend
│   ├── src/
│   │   └── main/
│   │       ├── java/com/grievancehub/
│   │       │   ├── config/    # Configuration classes
│   │       │   ├── controller/# REST controllers
│   │       │   ├── dto/       # Data transfer objects
│   │       │   ├── exception/ # Exception handling
│   │       │   ├── model/     # JPA entities
│   │       │   ├── repository/# JPA repositories
│   │       │   ├── security/  # Security & JWT
│   │       │   └── service/   # Business logic
│   │       └── resources/
│   │           └── application.properties
│   └── pom.xml
├── frontend/                   # React frontend
│   ├── src/
│   │   ├── components/        # Reusable components
│   │   ├── context/           # React context providers
│   │   ├── lib/               # Utility functions
│   │   ├── pages/             # Page components
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── .env
│   └── package.json
├── database/                   # Database setup
│   ├── docker-compose.yml
│   ├── schema.sql            # Database schema
│   ├── seed.sql              # Sample data
│   └── init.sql              # Initialization scripts
└── README.md
```

## Development

### Backend Development
```bash
cd backend
.\mvnw.cmd spring-boot:run
```

### Frontend Development
```bash
cd frontend
npm run dev
```

### Building for Production
```bash
# Backend
cd backend
.\mvnw.cmd clean package

# Frontend
cd frontend
npm run build
```

## Testing

### Backend Tests
```bash
cd backend
.\mvnw.cmd test
```

### Frontend Linting
```bash
cd frontend
npm run lint
```

## Troubleshooting

### Database Connection Issues
- Ensure Docker is running
- Check if PostgreSQL container is up: `docker ps`
- Verify database credentials in `application.properties`

### Port Conflicts
- Backend uses port 8080
- Frontend uses port 5173
- Database uses port 5433
- Change ports in respective configuration files if needed

### JWT Token Issues
- Ensure JWT secret is configured in `application.properties`
- Token expiration is set to 24 hours by default

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is aligned with SDG 16 goals for transparent and accountable governance.

## Support

For issues and questions, please refer to the project documentation or contact the development team.

---

**Built with ❤️ for better governance and citizen empowerment**
