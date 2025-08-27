import { Request, Response } from "express";
import { AppDataSource } from "../config/database";
import { User, UserRole } from "../entities/User";
import { validate } from "class-validator";
import bcrypt from "bcrypt";
import { generateTokenPair } from "../utils/jwtUtils";
import { ObjectId } from "mongodb";
import logger from "../utils/logger";

/**
 * @openapi
 * components:
 *   schemas:
 *     User:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *         name:
 *           type: string
 *         email:
 *           type: string
 *         role:
 *           type: string
 *           enum: [admin, staff]
 *         phone:
 *           type: string
 *         city:
 *           type: string
 *         country:
 *           type: string
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 *     RegisterRequest:
 *       type: object
 *       required:
 *         - name
 *         - email
 *         - password
 *       properties:
 *         name:
 *           type: string
 *         email:
 *           type: string
 *         password:
 *           type: string
 *         role:
 *           type: string
 *           enum: [admin, staff]
 *         phone:
 *           type: string
 *         city:
 *           type: string
 *         country:
 *           type: string
 *     LoginRequest:
 *       type: object
 *       required:
 *         - email
 *         - password
 *       properties:
 *         email:
 *           type: string
 *         password:
 *           type: string
 *     LoginResponse:
 *       type: object
 *       properties:
 *         message:
 *           type: string
 *         accessToken:
 *           type: string
 *         refreshToken:
 *           type: string
 *         expiresIn:
 *           type: number
 *         user:
 *           $ref: '#/components/schemas/User'
 */

const userRepository = AppDataSource.getRepository(User);

export const register = async (req: Request, res: Response) => {
    try {
        const { email, password, name, role, phone, city, country } = req.body;

        // Check if user already exists
        const existingUser = await userRepository.findOne({ where: { email } });
        if (existingUser) {
            logger.warn('Registration attempt with existing email', { email });
            return res.status(409).json({ 
                message: "User with this email already exists",
                code: "EMAIL_ALREADY_EXISTS"
            });
        }

        const user = new User();
        Object.assign(user, { email, password, name, role, phone, city, country });

        const errors = await validate(user);
        if (errors.length > 0) {
            logger.warn("Validation errors during registration", { errors });
            return res.status(400).json({ 
                message: "Validation failed",
                errors: errors.map((e) => e.constraints),
                code: "VALIDATION_ERROR"
            });
        }

        // Hash password with configurable rounds
        const saltRounds = parseInt(process.env['BCRYPT_ROUNDS'] || '12');
        user.password = await bcrypt.hash(user.password, saltRounds);

        // Set default role if not provided
        if (!user.role) {
            user.role = UserRole.STAFF;
        }

        await userRepository.save(user);
        
        logger.info(`User registered successfully: ${user.email}`);
        
        return res.status(201).json({ 
            message: "User registered successfully",
            userId: user.id
        });
    } catch (error: any) {
        logger.error("Error registering user", { error: error.message, stack: error.stack });
        return res.status(500).json({ 
            message: "Internal server error during registration",
            code: "REGISTRATION_ERROR"
        });
    }
};

export const login = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ 
                message: "Email and password are required",
                code: "MISSING_CREDENTIALS"
            });
        }

        const user = await userRepository.findOne({ where: { email } });
        if (!user) {
            logger.warn('Login attempt with non-existent email', { email });
            return res.status(401).json({ 
                message: "Invalid credentials",
                code: "INVALID_CREDENTIALS"
            });
        }

        const isValidPassword = await bcrypt.compare(password, user.password);
        if (!isValidPassword) {
            logger.warn('Login attempt with wrong password', { email });
            return res.status(401).json({ 
                message: "Invalid credentials",
                code: "INVALID_CREDENTIALS"
            });
        }

        const tokenPair = generateTokenPair({ id: user.id.toString(), role: user.role });
        
        logger.info(`User logged in successfully: ${user.email}`);
        
        return res.json({
            message: "Login successful",
            ...tokenPair,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                phone: user.phone,
                city: user.city,
                country: user.country
            }
        });
    } catch (error: any) {
        logger.error("Error during login", { error: error.message, stack: error.stack });
        return res.status(500).json({ 
            message: "Internal server error during login",
            code: "LOGIN_ERROR"
        });
    }
};

export const listUsers = async (req: Request, res: Response) => {
    try {
        const page = parseInt(req.query['page'] as string) || 1;
        const limit = Math.min(parseInt(req.query['limit'] as string) || 10, 100);
        const skip = (page - 1) * limit;

        const [users, total] = await userRepository.findAndCount({
            select: ["id", "name", "email", "role", "phone", "city", "country"],
            skip,
            take: limit,
            order: { name: "ASC" }
        });

        const totalPages = Math.ceil(total / limit);

        logger.info(`Users listed by admin: ${req.user?.['id']}`, { page, limit, total });

        return res.json({
            users,
            pagination: {
                page,
                limit,
                total,
                totalPages,
                hasNext: page < totalPages,
                hasPrev: page > 1
            }
        });
    } catch (error: any) {
        logger.error("Error fetching users", { error: error.message, stack: error.stack });
        return res.status(500).json({ 
            message: "Internal server error while fetching users",
            code: "FETCH_USERS_ERROR"
        });
    }
};

export const searchUsers = async (req: Request, res: Response) => {
    try {
        const { name, email } = req.query;
        const page = parseInt(req.query['page'] as string) || 1;
        const limit = Math.min(parseInt(req.query['limit'] as string) || 10, 100);
        const skip = (page - 1) * limit;

        const query: any = {};

        if (name) {
            query.name = { $regex: name as string, $options: "i" };
        }
        if (email) {
            query.email = { $regex: email as string, $options: "i" };
        }

        const [users, total] = await userRepository.findAndCount({
            where: query,
            select: ["id", "name", "email", "role", "phone", "city", "country"],
            skip,
            take: limit,
            order: { name: "ASC" }
        });

        const totalPages = Math.ceil(total / limit);

        logger.info(`Users searched by admin: ${req.user?.['id']}`, { name, email, page, limit, total });

        return res.json({
            users,
            pagination: {
                page,
                limit,
                total,
                totalPages,
                hasNext: page < totalPages,
                hasPrev: page > 1
            },
            searchCriteria: { name, email }
        });
    } catch (error: any) {
        logger.error("Error searching users", { error: error.message, stack: error.stack });
        return res.status(500).json({ 
            message: "Internal server error while searching users",
            code: "SEARCH_USERS_ERROR"
        });
    }
};

export const filterUsersByCountry = async (req: Request, res: Response) => {
    try {
        const { country } = req.query;
        const page = parseInt(req.query['page'] as string) || 1;
        const limit = Math.min(parseInt(req.query['limit'] as string) || 10, 100);
        const skip = (page - 1) * limit;

        if (!country) {
            return res.status(400).json({ 
                message: "Country parameter is required",
                code: "MISSING_COUNTRY"
            });
        }

        const [users, total] = await userRepository.findAndCount({
            where: { country: String(country) },
            select: ["id", "name", "email", "role", "phone", "city", "country"],
            skip,
            take: limit,
            order: { name: "ASC" }
        });

        const totalPages = Math.ceil(total / limit);

        logger.info(`Users filtered by country: ${req.user?.['id']}`, { country, page, limit, total });

        return res.json({
            users,
            pagination: {
                page,
                limit,
                total,
                totalPages,
                hasNext: page < totalPages,
                hasPrev: page > 1
            },
            filterCriteria: { country }
        });
    } catch (error: any) {
        logger.error("Error filtering users", { error: error.message, stack: error.stack });
        return res.status(500).json({ 
            message: "Internal server error while filtering users",
            code: "FILTER_USERS_ERROR"
        });
    }
};

export const getUserDetails = async (req: Request, res: Response) => {
    try {
        const userId = req.params['id'];

        if (!ObjectId.isValid(userId as any)) {
            return res.status(400).json({ 
                message: "Invalid user ID format",
                code: "INVALID_USER_ID"
            });
        }

        // Check if user is accessing their own details or is admin
        if (req.user?.['role'] !== UserRole.ADMIN && req.user?.['id'] !== userId) {
            logger.warn('Unauthorized access attempt to user details', { 
                requestingUser: req.user?.['id'], 
                targetUser: userId 
            });
            return res.status(403).json({ 
                message: "Access denied",
                code: "ACCESS_DENIED"
            });
        }

        const user = await userRepository.findOne({ 
            where: { id: new ObjectId(userId || '') as any }, 
            select: ["id", "name", "email", "role", "phone", "city", "country"] 
        });

        if (!user) {
            return res.status(404).json({ 
                message: "User not found",
                code: "USER_NOT_FOUND"
            });
        }

        logger.info(`User details accessed: ${req.user?.['id']} -> ${userId}`);

        return res.json({ user });
    } catch (error: any) {
        logger.error("Error fetching user details", { error: error.message, stack: error.stack });
        return res.status(500).json({ 
            message: "Internal server error while fetching user details",
            code: "FETCH_USER_DETAILS_ERROR"
        });
    }
};

export const refreshToken = async (req: Request, res: Response) => {
    try {
        const { refreshToken } = req.body;

        if (!refreshToken) {
            return res.status(400).json({ 
                message: "Refresh token is required",
                code: "MISSING_REFRESH_TOKEN"
            });
        }

        // Verify refresh token and generate new token pair
        const { verifyRefreshToken, generateTokenPair } = await import("../utils/jwtUtils");
        const decoded = verifyRefreshToken(refreshToken);
        const tokenPair = generateTokenPair(decoded);

        logger.info(`Token refreshed for user: ${decoded.id}`);

        return res.json({
            message: "Token refreshed successfully",
            ...tokenPair
        });
    } catch (error: any) {
        logger.error("Error refreshing token", { error: error.message, stack: error.stack });
        return res.status(401).json({ 
            message: "Invalid or expired refresh token",
            code: "INVALID_REFRESH_TOKEN"
        });
    }
};
