const mongoose = require('mongoose');
const { DB_URL } = require('./keys');

const connectDB = async () => {
    try {
        await mongoose.connect(DB_URL, {
            serverSelectionTimeoutMS: 5000,
        });

        console.log("MongoDB Connected!");
    } catch (error) {
        console.error("Database connection error:", error.message);
        process.exit(1);
    }
};

mongoose.connection.on('disconnected', () => {
    console.warn("MongoDB disconnected");
});

module.exports = connectDB;
