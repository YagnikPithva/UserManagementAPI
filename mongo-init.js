// MongoDB initialization script
db = db.getSiblingDB('user_management');

// Create collections with proper indexes
db.createCollection('user');

// Create indexes for better performance
db.user.createIndex({ "email": 1 }, { unique: true });
db.user.createIndex({ "name": 1 });
db.user.createIndex({ "country": 1 });
db.user.createIndex({ "role": 1 });
db.user.createIndex({ "createdAt": 1 });

// Optional: Create a default admin user
// Uncomment the following lines if you want to create a default admin user
/*
db.user.insertOne({
    name: "Admin User",
    email: "admin@example.com",
    password: "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/HS.iK8i", // "admin123"
    role: "admin",
    phone: "",
    city: "",
    country: "",
    createdAt: new Date(),
    updatedAt: new Date()
});
*/

print('Database initialized successfully');
