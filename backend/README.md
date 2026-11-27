# Backend Service - Akhand Bharat Parishad Akhada Peeth

This folder contains the backend architecture for the Akhand Bharat Parishad Akhada Peeth platform.

## Architecture & Scalable Structure

The backend is organized into a modular, layered structure designed to scale seamlessly for future backend development:

```
backend/
├── src/
│   ├── config/          # Configuration files (DB connection, Razorpay setup, CORS)
│   ├── controllers/     # Request handlers & HTTP responses
│   ├── middlewares/     # Authentication, error handling, rate limiting, request validation
│   ├── models/          # Data schemas/models (Donations, Users, Inquiries)
│   ├── routes/          # Express/API route endpoints (e.g. /api/payments, /api/donations)
│   ├── services/        # Business logic & 3rd party integrations (Razorpay, Email, SMS)
│   └── utils/           # Helper utilities, logger, formatted API response helpers
├── .env.example         # Template for backend environment variables
└── README.md            # This documentation
```

## Planned Capabilities

1. **Razorpay Payment Gateway Integration**:
   - Server-side order creation (`POST /api/payments/create-order`)
   - Payment signature verification (`POST /api/payments/verify`)
   - Webhook listener for payment events (`payment.captured`, `payment.failed`)
   - Automated 80G tax receipt generation and emailing

2. **Database Integration**:
   - Persistent donation records with donor details and transaction IDs
   - Contact form submissions and inquiries management

3. **Admin Panel Development**:
   - Secure authentication (JWT / session)
   - Donation analytics, reports, and export options
   - Content and gallery management APIs
