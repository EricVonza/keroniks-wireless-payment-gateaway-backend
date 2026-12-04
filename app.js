require('dotenv').config();

const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const connectDB = require('./src/config/database');
const paymentRoutes = require('./src/routes/paymentRoutes');
const webhookRoutes = require('./src/routes/webhookRoutes');
const customerRoutes = require('./src/routes/customerRoutes');

const app = express();

// ==================== CORS SETUP (updated) ====================
app.use(cors({
    origin: function (origin, callback) {
        // Allow requests with no origin (Postman, curl, mobile apps, etc.)
        if (!origin) return callback(null, true);

        // Dynamic allowed origins from .env + backup
        const allowedOrigins = [
            'https://keroniks-wireless-payment.vercel.app',   // old Vercel URL (kept for safety)
            process.env.FRONTEND_URL
        ].filter(Boolean);

        if (allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        console.log(`[CORS blocked] Origin: ${origin}`);
        return callback(new Error('Origin not allowed by CORS'));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,      // Important if you ever use cookies/auth tokens
    maxAge: 600             // Cache preflight responses for 10 minutes
}));
app.use(express.json());

// ==================== Rate Limiting ====================
const lookupLimiter = rateLimit({ windowMs: 60 * 1000, max: 20 });
const paymentLimiter = rateLimit({ windowMs: 60 * 1000, max: 5 });

// ==================== Basic Health Check ====================
app.get('/', (req, res) => {
    res.json({
        success: true,
        message: 'Internet Billing API is running'
    });
});

// ==================== Routes ====================
app.use('/api/payments', paymentLimiter, paymentRoutes);
app.use('/api/payhero', webhookRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/accounts', lookupLimiter, customerRoutes);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, () => {
            console.log(`Billing API running on port ${PORT}`);
        });
    } catch (error) {
        console.error('Server startup failed:', error);
        process.exit(1);
    }
};

startServer();
