# User Management API - Production Ready

A robust, scalable Node.js REST API for user management built with Express, TypeORM, MongoDB, and TypeScript. Designed for production with comprehensive security, logging, validation, and monitoring features.

## 🚀 Features

- **🔐 Authentication & Authorization**: JWT-based authentication with role-based access control
- **📊 Database**: MongoDB with TypeORM for type-safe database operations
- **🛡️ Security**: Helmet, CORS, rate limiting, input validation, and password hashing
- **📝 API Documentation**: Auto-generated Swagger/OpenAPI documentation
- **📈 Monitoring**: Structured logging with Winston, request tracking, and health checks
- **🧪 Testing**: Jest configuration with test setup and coverage reporting
- **🐳 Docker**: Multi-stage Docker builds with production optimizations
- **⚡ Performance**: Compression, caching, and optimized database queries
- **🔄 Refresh Tokens**: Secure token refresh mechanism
- **📄 Pagination**: Efficient pagination for large datasets
- **🔍 Search & Filtering**: Advanced user search and filtering capabilities

## 📋 Prerequisites

- **Node.js**: v18 or higher
- **MongoDB**: v6.0 or higher (local or cloud instance)
- **npm**: v8 or higher

## 🛠️ Installation & Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd UserManagementAPI
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Configuration

Copy the environment example file and configure your settings:

```bash
cp env.example .env
```

Edit `.env` with your configuration:

```env
# Database Configuration
MONGODB_URI=mongodb://localhost:27017/user_management
MONGODB_USER=your_mongodb_user
MONGODB_PASSWORD=your_mongodb_password

# JWT Configuration
JWT_SECRET=your_super_secure_jwt_secret_key_here_make_it_long_and_random
JWT_EXPIRES_IN=1h
JWT_REFRESH_SECRET=your_refresh_token_secret_key
JWT_REFRESH_EXPIRES_IN=7d

# Server Configuration
PORT=3000
NODE_ENV=development
HOST=localhost

# Rate Limiting
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX=100

# Logging
LOG_LEVEL=info
LOG_FILE_PATH=logs/app.log

# Security
BCRYPT_ROUNDS=12
CORS_ORIGIN=http://localhost:3000

# API Configuration
API_PREFIX=/api
SWAGGER_ENABLED=true

# Production Settings
ENABLE_COMPRESSION=true
ENABLE_HELMET=true
ENABLE_RATE_LIMIT=true
```

### 4. Database Setup

Ensure MongoDB is running and accessible. The application will automatically create the necessary collections and indexes.

### 5. Start the Application

#### Development Mode
```bash
npm run dev
```

#### Production Mode
```bash
npm run build
npm start
```

#### With Docker
```bash
docker-compose up -d
```

## 📚 API Documentation

Once the server is running, access the interactive API documentation:

- **Swagger UI**: http://localhost:3000/api-docs
- **Health Check**: http://localhost:3000/health

## 🔌 API Endpoints

### Authentication

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/auth/register` | Register a new user | No |
| POST | `/api/auth/login` | Login user | No |
| POST | `/api/auth/refresh` | Refresh access token | No |

### User Management

| Method | Endpoint | Description | Auth Required | Role Required |
|--------|----------|-------------|---------------|---------------|
| GET | `/api/users` | List all users | Yes | Admin |
| GET | `/api/users/search` | Search users | Yes | Admin |
| GET | `/api/users/filter` | Filter users by country | Yes | Admin |
| GET | `/api/users/:id` | Get user details | Yes | Admin/Own |

### Request Examples

#### Register User
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "SecurePass123",
    "role": "staff",
    "phone": "+1234567890",
    "city": "New York",
    "country": "USA"
  }'
```

#### Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "SecurePass123"
  }'
```

#### List Users (Admin Only)
```bash
curl -X GET http://localhost:3000/api/users \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json"
```

## 🧪 Testing

### Run Tests
```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test -- --coverage
```

### Test Structure
```
src/
├── test/
│   ├── setup.ts          # Test configuration
│   ├── auth.test.ts      # Authentication tests
│   ├── users.test.ts     # User management tests
│   └── middleware.test.ts # Middleware tests
```

## 🐳 Docker Deployment

### Build and Run with Docker Compose

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f api

# Stop services
docker-compose down
```

### Production Docker Build

```bash
# Build production image
docker build -t user-management-api .

# Run container
docker run -p 3000:3000 \
  -e MONGODB_URI=mongodb://your-mongodb:27017/user_management \
  -e JWT_SECRET=your-secret \
  user-management-api
```

## 🔧 Development

### Available Scripts

```bash
npm run dev          # Start development server
npm run dev:watch    # Start with nodemon
npm run build        # Build for production
npm run start        # Start production server
npm run test         # Run tests
npm run test:watch   # Run tests in watch mode
npm run lint         # Run ESLint
npm run lint:fix     # Fix ESLint issues
npm run type-check   # TypeScript type checking
npm run clean        # Clean build artifacts
```

### Code Quality

The project uses:
- **ESLint**: Code linting with TypeScript support
- **Prettier**: Code formatting (configured in VS Code)
- **TypeScript**: Strict type checking
- **Jest**: Unit and integration testing

## 📊 Monitoring & Logging

### Log Levels
- **ERROR**: Application errors and exceptions
- **WARN**: Warning conditions
- **INFO**: General information
- **DEBUG**: Detailed debugging information

### Log Files
- `logs/error.log`: Error-level logs
- `logs/combined.log`: All logs
- `logs/exceptions.log`: Unhandled exceptions
- `logs/rejections.log`: Unhandled promise rejections

### Health Check
The application provides a health check endpoint at `/health` that returns:
- Application status
- Uptime
- Environment information
- Version information

## 🔒 Security Features

- **Helmet**: Security headers
- **CORS**: Cross-origin resource sharing
- **Rate Limiting**: Request throttling
- **Input Validation**: Request data validation
- **Password Hashing**: Bcrypt with configurable rounds
- **JWT Security**: Token-based authentication
- **SQL Injection Protection**: TypeORM parameterized queries
- **XSS Protection**: Input sanitization

## 🚀 Production Deployment

### Environment Variables for Production

```env
NODE_ENV=production
MONGODB_URI=mongodb://your-production-mongodb:27017/user_management
JWT_SECRET=your-super-secure-production-secret
JWT_REFRESH_SECRET=your-super-secure-refresh-secret
LOG_LEVEL=info
ENABLE_COMPRESSION=true
ENABLE_HELMET=true
ENABLE_RATE_LIMIT=true
```

### Performance Optimizations

- **Database Indexing**: Optimized indexes for common queries
- **Connection Pooling**: Efficient database connections
- **Response Compression**: Gzip compression for responses
- **Caching**: Request-level caching where appropriate
- **Pagination**: Efficient handling of large datasets

### Monitoring Recommendations

- **Application Monitoring**: New Relic, DataDog, or similar
- **Database Monitoring**: MongoDB Atlas or self-hosted monitoring
- **Log Aggregation**: ELK Stack, Splunk, or cloud logging
- **Health Checks**: Load balancer health checks
- **Metrics**: Prometheus + Grafana for metrics

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines

- Follow TypeScript best practices
- Write tests for new features
- Update documentation
- Follow the existing code style
- Ensure all tests pass

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the API documentation at `/api-docs`
- Review the logs for debugging information

## 🔄 Changelog

### v1.0.0
- Initial production-ready release
- Complete user management functionality
- Security features and monitoring
- Docker support
- Comprehensive testing setup
