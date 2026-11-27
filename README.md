# Akhand Bharat Parishad Akhada Peeth

A modern web platform for Akhand Bharat Parishad Akhada Peeth NGO and Gaushala, built with React, TypeScript, Tailwind CSS, and GSAP animations.

---

## Project Structure

The project has been organized into a clean, systematic, and scalable monorepo structure with decoupled frontend and backend:

```
Akhand-Bharat-Parishad-Akhada-Peeth/
├── frontend/                  # React + TypeScript + Vite client application
│   ├── public/                # Static assets, logos, and images
│   ├── src/                   # Source code
│   │   ├── assets/            # Component-level assets
│   │   ├── components/        # Reusable UI components (Navbar, Footer, ScrollToTop)
│   │   ├── pages/             # Route pages (Home, About, Gaushala, Donate, Contact, Gallery)
│   │   ├── App.css            # Application global styles
│   │   ├── App.tsx            # Main router & app component
│   │   ├── index.css          # Tailwind CSS directives
│   │   └── main.tsx           # Application entry point
│   ├── .env.example           # Frontend environment variables template
│   ├── index.html             # Vite entry HTML
│   ├── package.json           # Frontend dependencies and scripts
│   ├── tailwind.config.js     # Tailwind CSS styling configuration
│   ├── postcss.config.js      # PostCSS configuration
│   ├── tsconfig*.json         # TypeScript configuration files
│   ├── eslint.config.js       # ESLint configuration
│   ├── vercel.json            # Vercel deployment rewrite rules for frontend
│   └── vite.config.ts         # Vite bundler configuration
│
├── backend/                   # Backend API service (Scalable architecture)
│   ├── src/
│   │   ├── config/            # DB, environment & third-party service configs
│   │   ├── controllers/       # Request handlers
│   │   ├── middlewares/       # Authentication, error handling & validation
│   │   ├── models/            # Data schemas (Donations, Inquiries, Users)
│   │   ├── routes/            # API route definitions
│   │   ├── services/          # Business logic & Razorpay payment services
│   │   └── utils/             # Helper utilities, loggers, response formatters
│   ├── .env.example           # Backend environment variables template
│   └── README.md              # Backend documentation and roadmap
│
├── package.json               # Root orchestrator scripts
├── .gitignore                 # Root Git ignore rules
├── RAZORPAY_SETUP.md          # Razorpay payment gateway integration guide
├── vercel.json                # Root Vercel deployment configuration
└── README.md                  # Project documentation
```

---

## Quick Start

### 1. Frontend Setup

```bash
# Navigate to frontend folder
cd frontend

# Install dependencies
npm install

# Start local development server
npm run dev

# Build for production
npm run build

# Run linter
npm run lint
```

Or from the project root:

```bash
# Run frontend dev server from root
npm run dev

# Build frontend from root
npm run build
```

---

## Payment Gateway Integration

The frontend includes Razorpay donation workflows. For complete integration instructions and setting up backend verification with webhooks, refer to:
- [RAZORPAY_SETUP.md](RAZORPAY_SETUP.md)
- [backend/README.md](backend/README.md)
