import express from "express";
import { initializeDatabase } from "./config/database";
import { specs } from "./config/swagger";
import userRoutes from "./routes/userRoutes";
import * as dotenv from "dotenv";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import swaggerUi from "swagger-ui-express";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import logger from "./utils/logger";
import cors from "cors";
import compression from "compression";
import morgan from "morgan";
import "express-async-errors";

// Load environment variables
dotenv.config();

const app = express();

// Trust proxy for rate limiting and IP detection
app.set('trust proxy', 1);

// Security middleware
if (process.env['ENABLE_HELMET'] !== 'false') {
    app.use(helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                styleSrc: ["'self'", "'unsafe-inline'"],
                scriptSrc: ["'self'"],
                imgSrc: ["'self'", "data:", "https:"],
            },
        },
        crossOriginEmbedderPolicy: false,
    }));
}

// CORS configuration
const corsOptions = {
    origin: process.env['CORS_ORIGIN'] || '*',
    credentials: true,
    optionsSuccessStatus: 200,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
};
app.use(cors(corsOptions));

// Compression middleware
if (process.env['ENABLE_COMPRESSION'] !== 'false') {
    app.use(compression());
}

// Request logging
if (process.env['NODE_ENV'] !== 'test') {
    app.use(morgan('combined', {
        stream: {
            write: (message: string) => logger.info(message.trim())
        }
    }));
}

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting
if (process.env['ENABLE_RATE_LIMIT'] !== 'false') {
    const limiter = rateLimit({
        windowMs: parseInt(process.env['RATE_LIMIT_WINDOW_MS'] || '60000'),
        max: parseInt(process.env['RATE_LIMIT_MAX'] || '100'),
        message: {
            message: "Too many requests, please try again later.",
            code: "RATE_LIMIT_EXCEEDED"
        },
        standardHeaders: true,
        legacyHeaders: false,
        skip: (req) => {
            // Skip rate limiting for health checks
            return req.path === '/health';
        }
    });
    app.use(limiter);
}

// Request ID middleware
app.use((req, res, next) => {
    req.headers['x-request-id'] = req.headers['x-request-id'] || 
        `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    res.setHeader('X-Request-ID', req.headers['x-request-id']);
    next();
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env['NODE_ENV'] || 'development',
        version: process.env['npm_package_version'] || '1.0.0'
    });
});

// API routes
const apiPrefix = process.env['API_PREFIX'] || '/api';
app.use(apiPrefix, userRoutes);

// Swagger documentation
if (process.env['SWAGGER_ENABLED'] !== 'false') {
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, {
        customCss: '.swagger-ui .topbar { display: none }',
        customSiteTitle: 'User Management API Documentation',
        customfavIcon: '/favicon.ico',
        swaggerOptions: {
            persistAuthorization: true,
            displayRequestDuration: true,
            filter: true,
            deepLinking: true
        }
    }));
}

// 404 handler
app.use(notFoundHandler);

// Error handling middleware (must be last)
app.use(errorHandler);

// Graceful shutdown handling
const gracefulShutdown = async (signal: string) => {
    logger.info(`Received ${signal}, starting graceful shutdown...`);
    
    // Close server
    server.close(() => {
        logger.info('HTTP server closed');
    });
    
    // Close database connection
    try {
        const { closeDatabase } = await import('./config/database');
        await closeDatabase();
        logger.info('Database connection closed');
    } catch (error) {
        logger.error('Error closing database connection:', error);
    }
    
    process.exit(0);
};

// Start server
const PORT = parseInt(process.env['PORT'] || '3000');
const HOST = process.env['HOST'] || 'localhost';

const startServer = async () => {
    try {
        // Initialize database
        await initializeDatabase();
        
        // Start HTTP server
        const server = app.listen(PORT, HOST, () => {
            logger.info(`Server running on http://${HOST}:${PORT} in ${process.env['NODE_ENV'] || 'development'} mode`);
            logger.info(`API Documentation available at http://${HOST}:${PORT}/api-docs`);
            logger.info(`Health check available at http://${HOST}:${PORT}/health`);
        });

        // Graceful shutdown handlers
        process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
        process.on('SIGINT', () => gracefulShutdown('SIGINT'));
        
        // Unhandled promise rejections
        process.on('unhandledRejection', (reason, promise) => {
            logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
            gracefulShutdown('unhandledRejection');
        });
        
        // Uncaught exceptions
        process.on('uncaughtException', (error) => {
            logger.error('Uncaught Exception:', error);
            gracefulShutdown('uncaughtException');
        });

        return server;
    } catch (error) {
        logger.error('Failed to start server:', error);
        process.exit(1);
    }
};

// Start the server if this file is run directly
if (require.main === module) {
    startServer();
}

export default app;