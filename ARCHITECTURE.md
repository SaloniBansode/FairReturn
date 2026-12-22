# FairReturn Architecture

## System Overview

FairReturn uses a React single-page application for the four role experiences and an
Express REST API for authentication, authorization, business workflows, uploads,
AI assistance, notifications, and audit logging. MongoDB stores transactional and
historical records. The frontend contains no secrets and calls only the backend API.

## Folder Structure

```text
fairreturn/
  frontend/
    src/
      app/
      components/
      features/
      hooks/
      layouts/
      lib/
      pages/
      router/
      types/
    public/
  backend/
    src/
      config/
      controllers/
      middleware/
      models/
      routes/
      services/
      utils/
    tests/
  .env.example
  package.json
  README.md
  ARCHITECTURE.md
```

## Required Dependencies

Frontend: React, Vite, React Router DOM, Axios, React Hook Form, Recharts, Tailwind CSS,
Lucide React, and the Vite React plugin.

Backend: Express, Mongoose, JWT, bcryptjs, Zod, Helmet, CORS, express-rate-limit,
Multer, Cloudinary, Nodemailer, dotenv, Nodemon, Vitest, and Supertest.

## Database Design

Primary Mongoose models:

- `User`: identity, hashed credentials, role, status, and profile.
- `Product`: seller, SKU, category, details, and original media.
- `Order`: customer, seller, product line, total, dates, status, and identifiers.
- `ProductConditionRecord`: dispatch condition, serial data, accessories, and photos.
- `ReturnRequest`: order/product, reason, evidence, policy reference, status, and appeal state.
- `VerificationReport`: AI-provider metadata, findings, uncertainty, evidence, and recommendations.
- `Inspection`: assignment, inspector, checklist, media, findings, and immutable change history.
- `Appeal`: disputed request, customer argument, review status, and human reviewer decision.
- `ReturnPolicy`: jurisdiction, category/seller scope, permitted reasons, windows, and rules.
- `Notification`: recipient, channel, template, delivery state, and audit metadata.
- `AuditLog`: actor, action, entity, before/after metadata, and timestamp.

Authorization is enforced in middleware and in mutation services. Verification and
inspection records are append-oriented; destructive or privileged updates require
role checks and audit entries.

## Development Roadmap

1. Architecture and monorepo foundation.
2. React/Tailwind application shell and shared UI components.
3. Express server, security middleware, health route, and API test setup.
4. Mongoose connection and core models.
5. JWT registration/login and role-aware routing.
6. Product, order, and return workflows.
7. Upload handling and image storage abstraction.
8. Mock/real AI verification provider abstraction.
9. Inspection, appeals, and human review.
10. Seller/admin dashboards, notifications, and audit logs.
11. Tests, security checks, sample data, and final integration.
