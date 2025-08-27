import { DataSource } from 'typeorm';
import { User } from '../entities/User';
import * as dotenv from 'dotenv';
import logger from '../utils/logger';

dotenv.config();

export const AppDataSource = new DataSource({
    type: "mongodb",
    url: process.env['MONGODB_URI'] || "mongodb://localhost:27017/user_management",
    database: "user_management",
    synchronize: process.env['NODE_ENV'] !== "production",
    logging: process.env['NODE_ENV'] !== "production",
    entities: [User]
});

// Database connection management
export const initializeDatabase = async (): Promise<void> => {
    try {
        await AppDataSource.initialize();
        logger.info('Database connection established successfully');
        
        // Test the connection
        await AppDataSource.query('db.runCommand({ping: 1})');
        logger.info('Database ping successful');
        
    } catch (error) {
        logger.error('Error connecting to database:', error);
        throw error;
    }
};

export const closeDatabase = async (): Promise<void> => {
    try {
        if (AppDataSource.isInitialized) {
            await AppDataSource.destroy();
            logger.info('Database connection closed successfully');
        }
    } catch (error) {
        logger.error('Error closing database connection:', error);
        throw error;
    }
};

// Graceful shutdown handling
process.on('SIGINT', async () => {
    logger.info('Received SIGINT, closing database connection...');
    await closeDatabase();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    logger.info('Received SIGTERM, closing database connection...');
    await closeDatabase();
    process.exit(0);
});

export default AppDataSource;