import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import volunteerRoutes from './routes/volunteerRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import emailRoutes from './routes/emailRoutes.js';
import galleryRoutes from './routes/galleryRoutes.js';
import donationRoutes from './routes/donationRoutes.js';
import orderRoutes from './routes/orderRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const CORS_ORIGINS = (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

// Middlewares
app.use(
    cors({
        origin: CORS_ORIGINS,
        credentials: true,
    })
);
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/volunteers', volunteerRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/email', emailRoutes);
app.use('/api/gallery', galleryRoutes);
app.use('/api/donations', donationRoutes);
app.use('/api/orders', orderRoutes);

// Health check endpoint
app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'abpap-backend' });
});

// Start Server
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});