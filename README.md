# Multi-Tenant Ordering & Inventory API

A scalable, production-grade SaaS backend API built with **NestJS**, **TypeScript**, **PostgreSQL**, and **Prisma ORM**. Designed to power multiple stores, supermarkets, restaurants, and cafes on a single server with strict tenant isolation, Role-Based Access Control (RBAC), atomic inventory transactions, and automated payment fee workflows.

## Key Features
- **Multi-Tenant Architecture:** Single database supporting multiple independent stores (`tenantId` isolation enforced via JWT claims).
- **Authentication & RBAC:** Secure JWT authentication with `bcrypt` password hashing and role-based guards (`SUPER_ADMIN`, `TENANT_OWNER`, `STAFF`, `CUSTOMER`).
- **Atomic Order Processing:** Uses Prisma `$transaction` to validate prices server-side, prevent race-condition overselling, decrement product stock, and create payment records atomically.
- **Payment Workflows:** Built-in support for Cash, InstaPay, and Vodafone Cash with tiered service fee calculation and receipt verification (`UNDER_REVIEW` status).
- **Interactive API Docs:** Full OpenAPI / Swagger documentation available at `/api/docs`.

## Tech Stack
- **Framework:** NestJS 11, TypeScript
- **Database & ORM:** PostgreSQL, Prisma 6
- **Auth & Security:** Passport JWT, Bcrypt, Class-Validator
- **Docs:** Swagger (OpenAPI 3.0)

## Quick Start

```bash
# 1. Install dependencies
npm install --legacy-peer-deps

# 2. Configure environment variables (.env)
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/ordering_db?schema=public"
JWT_SECRET="your-secret-key"

# 3. Run database migrations & generate Prisma client
npx prisma migrate dev
npx prisma generate

# 4. Start development server
npm run start:dev
