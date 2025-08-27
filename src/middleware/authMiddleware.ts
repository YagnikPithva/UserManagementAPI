import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { UserRole } from "../entities/User";
import logger from "../utils/logger";

interface JWTPayload {
    id: string;
    role: UserRole;
    iat: number;
    exp: number;
}

export const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
    try {
        const authHeader = req.headers.authorization;
        
        if (!authHeader) {
            logger.warn('No authorization header provided', { 
                ip: req.ip, 
                path: req.path 
            });
            return res.status(401).json({ 
                message: "Authorization header is required",
                code: "MISSING_AUTH_HEADER"
            });
        }

        const token = authHeader.startsWith('Bearer ') 
            ? authHeader.substring(7) 
            : authHeader;

        if (!token) {
            logger.warn('No token provided in authorization header', { 
                ip: req.ip, 
                path: req.path 
            });
            return res.status(401).json({ 
                message: "Bearer token is required",
                code: "MISSING_TOKEN"
            });
        }

        const jwtSecret = process.env['JWT_SECRET'];
        if (!jwtSecret) {
            logger.error('JWT_SECRET is not configured');
            return res.status(500).json({ 
                message: "Server configuration error",
                code: "JWT_CONFIG_ERROR"
            });
        }

        const decoded = jwt.verify(token, jwtSecret) as JWTPayload;
        
        // Validate token payload
        if (!decoded.id || !decoded.role) {
            logger.warn('Invalid token payload', { 
                ip: req.ip, 
                path: req.path 
            });
            return res.status(401).json({ 
                message: "Invalid token payload",
                code: "INVALID_TOKEN_PAYLOAD"
            });
        }

        // Check if role is valid
        if (!Object.values(UserRole).includes(decoded.role)) {
            logger.warn('Invalid user role in token', { 
                ip: req.ip, 
                path: req.path, 
                role: decoded.role 
            });
            return res.status(401).json({ 
                message: "Invalid user role",
                code: "INVALID_ROLE"
            });
        }

        req.user = { 
            id: decoded.id, 
            role: decoded.role 
        };

        logger.debug('User authenticated successfully', { 
            userId: decoded.id, 
            role: decoded.role, 
            path: req.path 
        });

        next();
    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError) {
            logger.warn('JWT verification failed', { 
                error: error.message, 
                ip: req.ip, 
                path: req.path 
            });
            return res.status(401).json({ 
                message: "Invalid or expired token",
                code: "INVALID_TOKEN"
            });
        }

        if (error instanceof jwt.TokenExpiredError) {
            logger.warn('JWT token expired', { 
                ip: req.ip, 
                path: req.path 
            });
            return res.status(401).json({ 
                message: "Token has expired",
                code: "TOKEN_EXPIRED"
            });
        }

        logger.error('Authentication error', { 
            error: error instanceof Error ? error.message : 'Unknown error', 
            ip: req.ip, 
            path: req.path 
        });
        return res.status(500).json({ 
            message: "Authentication error",
            code: "AUTH_ERROR"
        });
    }
};

export const adminMiddleware = (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
        logger.warn('Admin middleware called without authentication', { 
            ip: req.ip, 
            path: req.path 
        });
        return res.status(401).json({ 
            message: "Authentication required",
            code: "AUTHENTICATION_REQUIRED"
        });
    }

    if (req.user.role !== UserRole.ADMIN) {
        logger.warn('Admin access denied', { 
            userId: req.user.id, 
            role: req.user.role, 
            ip: req.ip, 
            path: req.path 
        });
        return res.status(403).json({ 
            message: "Admin access required",
            code: "ADMIN_ACCESS_REQUIRED"
        });
    }

    logger.debug('Admin access granted', { 
        userId: req.user.id, 
        path: req.path 
    });
    next();
};

export const optionalAuthMiddleware = (req: Request, res: Response, next: NextFunction) => {
    try {
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            // Continue without authentication
            return next();
        }

        const token = authHeader.substring(7);
        const jwtSecret = process.env['JWT_SECRET'];
        
        if (!jwtSecret) {
            return next();
        }

        const decoded = jwt.verify(token, jwtSecret) as JWTPayload;
        
        if (decoded.id && decoded.role && Object.values(UserRole).includes(decoded.role)) {
            req.user = { 
                id: decoded.id, 
                role: decoded.role 
            };
        }

        next();
    } catch (error) {
        // Continue without authentication on error
        next();
    }
};