import jwt from "jsonwebtoken";
import { UserRole } from "../entities/User";
import logger from "./logger";

interface TokenPayload {
    id: string;
    role: UserRole;
}

interface TokenResponse {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
}

export const generateToken = (user: TokenPayload): string => {
    const jwtSecret = process.env['JWT_SECRET'];
    const expiresIn = process.env['JWT_EXPIRES_IN'] || '1h';
    
    if (!jwtSecret) {
        logger.error('JWT_SECRET is not configured');
        throw new Error('JWT configuration error');
    }

    return jwt.sign(
        { 
            id: user.id, 
            role: user.role 
        }, 
        jwtSecret, 
        { 
            expiresIn: expiresIn as any,
            issuer: 'user-management-api',
            audience: 'user-management-client'
        }
    );
};

export const generateRefreshToken = (user: TokenPayload): string => {
    const refreshSecret = process.env['JWT_REFRESH_SECRET'];
    const expiresIn = process.env['JWT_REFRESH_EXPIRES_IN'] || '7d';
    
    if (!refreshSecret) {
        logger.error('JWT_REFRESH_SECRET is not configured');
        throw new Error('JWT refresh configuration error');
    }

    return jwt.sign(
        { 
            id: user.id, 
            role: user.role,
            type: 'refresh'
        }, 
        refreshSecret, 
        { 
            expiresIn: expiresIn as any,
            issuer: 'user-management-api',
            audience: 'user-management-client'
        }
    );
};

export const generateTokenPair = (user: TokenPayload): TokenResponse => {
    const accessToken = generateToken(user);
    const refreshToken = generateRefreshToken(user);
    const expiresIn = parseInt(process.env['JWT_EXPIRES_IN']?.replace('h', '') || '1') * 3600; // Convert to seconds

    return {
        accessToken,
        refreshToken,
        expiresIn
    };
};

export const verifyToken = (token: string): TokenPayload => {
    const jwtSecret = process.env['JWT_SECRET'];
    
    if (!jwtSecret) {
        logger.error('JWT_SECRET is not configured');
        throw new Error('JWT configuration error');
    }

    try {
        const decoded = jwt.verify(token, jwtSecret) as TokenPayload & { iat: number; exp: number };
        return {
            id: decoded.id,
            role: decoded.role
        };
    } catch (error) {
        logger.warn('Token verification failed', { error: error instanceof Error ? error.message : 'Unknown error' });
        throw error;
    }
};

export const verifyRefreshToken = (token: string): TokenPayload => {
    const refreshSecret = process.env['JWT_REFRESH_SECRET'];
    
    if (!refreshSecret) {
        logger.error('JWT_REFRESH_SECRET is not configured');
        throw new Error('JWT refresh configuration error');
    }

    try {
        const decoded = jwt.verify(token, refreshSecret) as TokenPayload & { iat: number; exp: number; type: string };
        
        if (decoded.type !== 'refresh') {
            throw new Error('Invalid token type');
        }

        return {
            id: decoded.id,
            role: decoded.role
        };
    } catch (error) {
        logger.warn('Refresh token verification failed', { error: error instanceof Error ? error.message : 'Unknown error' });
        throw error;
    }
};

export const decodeToken = (token: string): any => {
    try {
        return jwt.decode(token);
    } catch (error) {
        logger.warn('Token decode failed', { error: error instanceof Error ? error.message : 'Unknown error' });
        return null;
    }
};

export const isTokenExpired = (token: string): boolean => {
    try {
        const decoded = jwt.decode(token) as any;
        if (!decoded || !decoded.exp) {
            return true;
        }
        
        const currentTime = Math.floor(Date.now() / 1000);
        return decoded.exp < currentTime;
    } catch (error) {
        logger.warn('Token expiration check failed', { error: error instanceof Error ? error.message : 'Unknown error' });
        return true;
    }
};
