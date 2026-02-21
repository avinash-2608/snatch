# GeoOffer Platform 🌍

**Geo-intelligent offline commerce discovery — full-stack, production-ready.**

---

## 🗂 Project Structure

```
geoOffer/
├── backend/           # Node.js + Express + Prisma API
│   ├── server.js
│   ├── prisma/
│   │   └── schema.prisma
│   └── src/
│       ├── routes/    # auth, feed, offers, coupons, rewards, stores, admin, analytics
│       ├── middleware/ # auth, rbac, rateLimiter, errorHandler
│       ├── services/  # recommendationEngine, fraudDetection
│       └── utils/     # jwt, logger, auditLog
└── frontend/          # Next.js 14 + Tailwind + Framer Motion
    ├── app/           # pages (feed, auth, coupon, rewards, store, admin)
    ├── components/    # Navbar, Sidebar, OfferCard, providers
    └── lib/           # api.ts, store.ts (Zustand)
```

---

## ⚡ Quick Start

### Prerequisites
- Node.js 20+
- PostgreSQL 14+ with PostGIS extension
- Redis 7+

### 1. Backend

```bash
cd backend
cp .env.example .env
# Fill in DATABASE_URL, REDIS_URL, JWT_SECRET etc.

npm install
npx prisma db push        # Create tables
npm run dev               # Starts on :4000
```

### 2. Frontend

```bash
cd frontend
npm install

# Create .env.local:
echo "NEXT_PUBLIC_API_URL=http://localhost:4000" > .env.local

npm run dev               # Starts on :3000
```

---

## 🔑 Environment Variables

### Backend `.env`

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string with PostGIS |
| `REDIS_URL` | Redis connection string |
| `JWT_SECRET` | Min 64 char secret for access tokens |
| `JWT_REFRESH_SECRET` | Min 64 char secret for refresh tokens |
| `PORT` | API port (default: 4000) |
| `ALLOWED_ORIGINS` | Comma-separated allowed CORS origins |

### Frontend `.env.local`

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend API URL |

---

## 🏗 Architecture

### Backend Stack
| Layer | Tech |
|---|---|
| Runtime | Node.js 20 + Express |
| Database | PostgreSQL + PostGIS |
| ORM | Prisma |
| Cache | Redis (feed TTL 60s, token blacklist) |
| Auth | JWT (HS256) + bcrypt (cost 12) |
| Queue | BullMQ |
| Logging | Winston |

### Frontend Stack
| Layer | Tech |
|---|---|
| Framework | Next.js 14 (App Router) |
| Styling | Tailwind CSS + CSS custom properties |
| State | Zustand (auth) + TanStack Query (server) |
| Animation | Framer Motion + CSS keyframes |
| Charts | Recharts |
| QR | qrcode.react |

---

## 🧠 AI Recommendation Engine

FinalScore = (UserPref × 0.30) + (Collab × 0.20) + (Distance × 0.20) + (Trending × 0.15) + (Urgency × 0.10) + (Boost × 0.05)

- **UserPref**: Content-based from user_category_scores
- **Collab**: Collaborative from similar users' claim rates
- **Distance**: PostGIS geo-proximity (closer = higher)
- **Trending**: Claims in last 24h / max_redemptions
- **Urgency**: Exponential decay e^(-hours/48)
- **Boost**: Paid uplift from active ad campaigns

---

## 🔐 Security

- bcrypt cost factor 12 for password hashing
- JWT access token: 15m expiry; refresh: 7d sliding window
- One-time QR tokens: 128-bit crypto random (`GEO-XXXX-XXXX-XXXX`)
- Double-redemption prevention: DB unique constraint + atomic status update
- Rate limiting: login (10/15min), claims (5/min), API (100/min)
- CORS restricted to `ALLOWED_ORIGINS`
- Helmet CSP + HSTS on all responses
- Parameterized queries via Prisma (no SQL injection)

---

## 📱 Pages

| Route | Description |
|---|---|
| `/` | Landing page with hero, features, pricing |
| `/auth/login` | Login with JWT auth |
| `/auth/register` | 2-step registration + category onboarding |
| `/feed` | Personalized offer feed with sidebar |
| `/offer/[id]` | Offer detail page |
| `/coupon/[id]` | QR coupon with countdown |
| `/rewards` | Reward wallet with tier progress |
| `/store/dashboard` | Store admin analytics + offer management |
| `/admin/panel` | Super admin command center |

---

## 🎨 Design System

- **Fonts**: Playfair Display · Cabinet Grotesk · Plus Jakarta Sans · Geist Mono
- **Themes**: Light (warm parchment) + Dark (near-black) — CSS custom properties
- **Glass**: 5 glass variants with `backdrop-filter: blur()`
- **Skeuomorphism**: 3-layer gradient buttons, recessed inputs, raised cards
- **Animations**: Framer Motion page transitions + CSS micro-interactions

---

## 🚀 Deploy

### Backend (Railway / Render)
```bash
# Set env vars, then:
npm run db:migrate
npm start
```

### Frontend (Vercel)
```bash
vercel deploy
# Set NEXT_PUBLIC_API_URL to your Railway/Render URL
```

---

Built with ❤️ · GeoOffer v1.0.0
