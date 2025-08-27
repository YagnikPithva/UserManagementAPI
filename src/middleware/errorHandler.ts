import { Request, Response, NextFunction } from "express";
import logger from "../utils/logger";

interface AppError extends Error {
    status?: number;
    code?: string;
    isOperational?: boolean;
}

export class CustomError extends Error {
    public status: number;
    public code: string;
    public isOperational: boolean;

    constructor(message: string, status: number = 500, code: string = 'INTERNAL_ERROR') {
        super(message);
        this.status = status;
        this.code = code;
        this.isOperational = true;

        Error.captureStackTrace(this, this.constructor);
    }
}

export const errorHandler = (err: AppError, req: Request, res: Response, next: NextFunction) => {
    let error = { ...err };
    error.message = err.message;

    // Log error details
    logger.error('Error occurred', {
        message: err.message,
        stack: err.stack,
        path: req.path,
        method: req.method,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        status: err.status || 500,
        code: err.code || 'UNKNOWN_ERROR'
    });

    // Mongoose bad ObjectId
    if (err.name === 'CastError') {
        const message = 'Resource not found';
        error = new CustomError(message, 404, 'RESOURCE_NOT_FOUND');
    }

    // Mongoose duplicate key
    if (err.name === 'MongoError' && (err as any).code === 11000) {
        const message = 'Duplicate field value entered';
        error = new CustomError(message, 400, 'DUPLICATE_FIELD');
    }

    // Mongoose validation error
    if (err.name === 'ValidationError') {
        const message = Object.values((err as any).errors).map((val: any) => val.message).join(', ');
        error = new CustomError(message, 400, 'VALIDATION_ERROR');
    }

    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        const message = 'Invalid token';
        error = new CustomError(message, 401, 'INVALID_TOKEN');
    }

    if (err.name === 'TokenExpiredError') {
        const message = 'Token expired';
        error = new CustomError(message, 401, 'TOKEN_EXPIRED');
    }

    // TypeORM errors
    if (err.name === 'QueryFailedError') {
        const message = 'Database query failed';
        error = new CustomError(message, 500, 'DATABASE_ERROR');
    }

    // Rate limit errors
    if (err.message && err.message.includes('Too many requests')) {
        const message = 'Too many requests, please try again later';
        error = new CustomError(message, 429, 'RATE_LIMIT_EXCEEDED');
    }

    // Default error response
    const statusCode = error.status || 500;
    const errorCode = error.code || 'INTERNAL_SERVER_ERROR';
    const message = error.message || 'Internal Server Error';

    // Don't leak error details in production
    const isDevelopment = process.env['NODE_ENV'] === 'development';
    
    const errorResponse: any = {
        message,
        code: errorCode,
        ...(isDevelopment && { stack: err.stack }),
        ...(isDevelopment && { path: req.path }),
        ...(isDevelopment && { method: req.method })
    };

    // Add timestamp
    errorResponse.timestamp = new Date().toISOString();

    // Add request ID if available
    if (req.headers['x-request-id']) {
        errorResponse.requestId = req.headers['x-request-id'];
    }

    res.status(statusCode).json(errorResponse);
};

export const notFoundHandler = (req: Request, res: Response, next: NextFunction) => {
    const error = new CustomError(`Route ${req.originalUrl} not found`, 404, 'ROUTE_NOT_FOUND');
    next(error);
};

export const asyncHandler = (fn: Function) => (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};