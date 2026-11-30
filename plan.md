# PHASE 1: PROJECT FOUNDATION & APPLICATION SKELETON
## Project: Telecom Customer Self-Care & Plan Management Portal

Act as a senior full-stack software architect and engineer. We are building a complete Telecom Customer Self-Care & Plan Management Portal as a team project.

Your task is to establish the complete project foundation, architecture, folder structure, database foundation, frontend application shell and backend skeleton.

IMPORTANT: This is Phase 1 only. Do not attempt to implement all the functional requirements or complete business workflows in this phase.

---

## 1. PROJECT OVERVIEW

The application will have three primary user interfaces:

1. Customer Portal
2. Customer Care Agent Console
3. Product Admin Console

All three interfaces must communicate with a common backend and database.

The system will simulate actual telecom integrations through mock services rather than connecting to real telecom operator infrastructure.

## 2. TECHNOLOGY STACK

Use the following technologies:

Frontend:
- React.js
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Axios
- Recharts (for future analytics)

Backend:
- Node.js
- Express.js
- TypeScript

Database:
- PostgreSQL
- Prisma ORM

Additional:
- JWT authentication architecture
- Role-Based Access Control (RBAC)
- REST APIs
- Zod for validation
- ESLint and Prettier
- Jest or Vitest for testing

Use stable, compatible package versions.

## 3. PROJECT ARCHITECTURE

Create a modular monolithic architecture initially.

Keep frontend and backend separately organized within a single repository.

Suggested structure:

telecom-selfcare/
│
├── frontend/
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── layouts/
│       ├── pages/
│       │   ├── customer/
│       │   ├── agent/
│       │   └── product-admin/
│       ├── routes/
│       ├── services/
│       ├── hooks/
│       ├── context/
│       ├── types/
│       └── App.tsx
│
├── backend/
│   └── src/
│       ├── config/
│       ├── middleware/
│       ├── modules/
│       ├── integrations/
│       │   ├── billing/
│       │   ├── payment/
│       │   ├── provisioning/
│       │   ├── usage/
│       │   └── sms/
│       ├── utils/
│       ├── types/
│       ├── app.ts
│       └── server.ts
│
├── database/
│   ├── schema/
│   ├── migrations/
│   └── seed/
│
├── docs/
│   ├── architecture.md
│   ├── database-design.md
│   ├── api-structure.md
│   └── development-roadmap.md
│
├── tests/
├── .env.example
├── .gitignore
├── README.md
└── package.json

You may improve this structure if necessary, but maintain clear separation of responsibilities.

## 4. FRONTEND FOUNDATION

Create the basic application shell.

Implement:

- Responsive application layout.
- Navigation sidebar.
- Top navigation bar.
- Reusable UI components.
- Loading states.
- Error states.
- Basic notification component.
- Protected route architecture.
- Role-based navigation.

Create separate dashboard layouts for:

Customer:
- Dashboard
- My Connections
- Usage
- Plans
- Recharge & Bills
- Add-ons
- Support

Customer Care Agent:
- Agent Dashboard
- Customer Search
- Customer Details
- Service Requests
- Complaints
- Goodwill Credits

Product Admin:
- Admin Dashboard
- Plan Management
- Add-on Management
- Eligibility Rules
- Scheduled Launches

For now, these pages can contain meaningful placeholder content. Do not implement their actual business functionality.

DESIGN REQUIREMENTS:

- Modern telecom SaaS dashboard.
- Professional and clean UI.
- Responsive desktop and mobile layouts.
- Consistent typography and spacing.
- Reusable cards, tables, buttons and forms.
- Clear visual hierarchy.
- Appropriate icons.
- Professional dashboard appearance.

Use a consistent design system across all three interfaces.

## 5. BACKEND FOUNDATION

Set up the Express application with:

- Centralized configuration.
- Environment variable management.
- Error-handling middleware.
- Request validation middleware.
- Logging.
- CORS configuration.
- REST API routing structure.
- Health-check endpoint.

Create the initial API structure:

/api/v1/auth
/api/v1/customers
/api/v1/connections
/api/v1/plans
/api/v1/usage
/api/v1/billing
/api/v1/payments
/api/v1/addons
/api/v1/tickets
/api/v1/agents
/api/v1/admin
/api/v1/notifications

Only establish the routing structure and basic responses. Actual business logic will be implemented in later phases.

Create a health endpoint:

GET /api/v1/health

It should return the application status and database connectivity status.

## 6. DATABASE FOUNDATION

Configure PostgreSQL and Prisma.

Design the initial database schema around the project's major entities:

- User
- Role
- Customer
- Account
- Connection
- Plan
- AddOn
- Subscription
- UsageBucket
- UsageRecord
- Recharge
- Bill
- Payment
- ProvisioningRequest
- ServiceRequest
- Ticket
- UsageCap
- Alert
- GoodwillCredit
- AuditLog

Establish appropriate primary keys, foreign keys, relationships and timestamps.

Do not implement every business rule at the database level yet.

Create initial migrations and development seed data.

Seed data should include:
- Sample customer accounts.
- Multiple mobile connections.
- Sample prepaid and postpaid plans.
- Sample customer care agents.
- Sample product administrators.
- Basic roles and permissions.

Use fictional customer information and phone numbers.

## 7. AUTHENTICATION AND AUTHORIZATION FOUNDATION

Establish the authentication architecture.

Required roles:

- CUSTOMER
- AGENT
- PRODUCT_ADMIN
- SUPERVISOR

Prepare:

- User model.
- Role-based permissions.
- Authentication middleware.
- Protected API routes.
- Protected frontend routes.
- Login page structure.

OTP generation, expiry, verification and lockout logic will be implemented in a subsequent phase.

Do not use insecure hardcoded production credentials.

## 8. MOCK INTEGRATION FOUNDATION

Create interfaces and placeholder adapters for the following external services:

1. Billing Service
2. Payment Gateway
3. Provisioning Service
4. Usage Mediation Service
5. SMS Gateway

Each integration should have a clearly defined interface so that its implementation can be added independently later.

Do not connect to actual telecom APIs or payment gateways.

## 9. DOCUMENTATION

Create documentation covering:

- Project overview.
- Architecture.
- Folder structure.
- Database relationships.
- API conventions.
- Environment configuration.
- Installation instructions.
- Development commands.
- How to run frontend and backend.
- Current implementation status.
- Planned future phases.

Include an architecture diagram using Mermaid where appropriate.

## 10. QUALITY REQUIREMENTS

- Use TypeScript throughout frontend and backend.
- Follow modular coding practices.
- Avoid unnecessary code duplication.
- Use reusable components.
- Keep business logic separate from controllers.
- Validate API inputs.
- Never expose secrets in source code.
- Provide meaningful error messages.
- Write initial tests for health checks and basic routing.
- Ensure frontend and backend build successfully.

## 11. IMPORTANT DEVELOPMENT RESTRICTIONS

This is only Phase 1.

DO NOT:
- Implement complete recharge workflows.
- Implement actual bill payment logic.
- Implement plan activation.
- Implement usage calculations.
- Implement complaint resolution workflows.
- Implement AI features.
- Implement the eight acceptance test scenarios.
- Build actual telecom integrations.

Only establish the foundation and prepare the architecture for these future implementations.

Do not generate unnecessary microservices. Keep the architecture simple and maintainable.

## 12. FINAL VERIFICATION

After implementation:

1. Install and verify dependencies.
2. Run database migrations.
3. Execute seed scripts.
4. Start the backend.
5. Start the frontend.
6. Verify the health endpoint.
7. Verify database connectivity.
8. Verify role-based page routing.
9. Run available tests.
10. Fix build errors and runtime errors.

Do not claim that something works without testing it.

## 13. FINAL REPORT

When Phase 1 is complete, provide:

- Implemented features.
- Final folder structure.
- Database schema summary.
- API endpoints created.
- Frontend pages created.
- Authentication architecture.
- Mock integration interfaces.
- Commands to run the application.
- Tests executed and their results.
- Known limitations.
- Recommended next development phase.

Do not start Phase 2 automatically.

Wait for further instructions.
