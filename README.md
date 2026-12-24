# NexaHome — Service Provider Web Application

NexaHome is a Next.js web application built for home service providers (experts) to onboard, verify their identity, discover and apply to homeowner job requests, manage active and completed jobs, track credits and subscriptions, and configure their professional profile.

---

## Key Features

- **Authentication & Security**
  - Email/phone registration and login, OTP verification, email verification, and password reset/change flows.
  - Social authentication via Firebase (Google / Apple).
  - Cookie-backed session hydration and automatic user state synchronization.

- **Guided Onboarding & Identity Verification**
  - Multi-step provider onboarding: profile setup (overview, service categories, profile photo), portfolio media upload, business documents, and account status tracking.
  - Identity verification powered by **Veriff InContext SDK** (`@veriff/incontext-sdk`), with a manual document upload fallback after repeated verification attempts.
  - Interactive walkthrough and **Driver.js** guided tutorials (`driver.js`).

- **Job Discovery & Management**
  - Provider job feed with search, category filtering (scoped to the provider's selected services), job type filtering (`one-time` / `recurring`), and radius distance slider.
  - Detailed job views, application submission, and job tracking across **Applied**, **Confirmed**, and **Completed** tabs.

- **Wallet, Credits & Subscriptions**
  - Credit plans and wallet balance management with checkout success/cancel flows.
  - Service category subscription plans and Verified Badge plans, including subscription purchase and user-initiated cancellation.
  - Transaction history with filtering and detailed receipt views.

- **Notifications & Profile Settings**
  - Real-time notification count badge, infinite-scroll notifications popover, mark-as-read, individual delete, and clear-all actions.
  - Browser push notification support via Firebase Cloud Messaging.
  - Account settings: contact preferences, address management, notification toggles, password management, issue reporting, legal policies, and account deletion.

---

## Tech Stack

| Category | Technology |
| --- | --- |
| **Framework** | [Next.js 16.2.4](https://nextjs.org/) (App Router, Turbopack, React Compiler) |
| **UI Library** | [React 19.2.4](https://react.dev/) |
| **Language** | [TypeScript 5](https://www.typescriptlang.org/) (`strict: true`) |
| **Styling & Components** | [Tailwind CSS 4](https://tailwindcss.com/), [Radix UI](https://www.radix-ui.com/), [shadcn](https://ui.shadcn.com/), `class-variance-authority`, `tailwind-merge`, `tw-animate-css` |
| **Icons & Typography** | [Lucide React](https://lucide.dev/), [React Icons](https://react-icons.github.io/react-icons/), `@fontsource/plus-jakarta-sans` |
| **Server State & Caching** | [TanStack React Query v5](https://tanstack.com/query/latest) |
| **Client State** | [Redux Toolkit](https://redux-toolkit.js.org/) & React Redux |
| **Forms & Validation** | [React Hook Form](https://react-hook-form.com/), `@hookform/resolvers`, [Zod v4](https://zod.dev/) |
| **HTTP Client** | [Axios](https://axios-http.com/) |
| **Charts & Tours** | [Recharts](https://recharts.org/), [Driver.js](https://driverjs.com/) |
| **Identity & Cloud** | [Veriff InContext SDK](https://www.veriff.com/), [Firebase](https://firebase.google.com/), `js-cookie` |

---

## Folder Structure

```text
Nexa-Home-Service-Provider/
├── public/                         # Static assets (images, icons, illustrations)
├── src/
│   ├── app/                        # Next.js App Router pages and route-scoped components
│   │   ├── app/                    # Dashboard & analytics views (lead performance, revenue, insights)
│   │   ├── auth/                   # Auth pages (login, register, OTP, email/password verification)
│   │   ├── credit-plans/           # Credit package selection pages
│   │   ├── home/                   # Main provider feed, job filters, stats, and notifications popover
│   │   ├── identity-verification/  # Identity verification & Veriff integration routes
│   │   ├── jobs/                   # Job detail and application routes
│   │   ├── my-jobs/                # Active, confirmed, and completed jobs management
│   │   ├── onboarding/             # Multi-step onboarding (profile, portfolio, docs, ID card, status)
│   │   ├── profile-settings/       # Account settings, billing plans, addresses, policies, support
│   │   ├── tutorial/               # Guided tutorial pages for onboarding and home workflows
│   │   ├── user-profile/           # Public/provider profile view, basic info, portfolio, edit dialog
│   │   ├── Walkthrough/            # Introductory walkthrough (credit plans & verified badge)
│   │   └── wallet/                 # Wallet overview and payment success/cancel callbacks
│   ├── components/                 # Shared reusable UI and domain components
│   │   ├── auth/                   # Auth forms, layout, session hydrator, Firebase init, plan modal
│   │   ├── jobs/                   # Shared job cards and job-related UI
│   │   ├── layout/                 # Shared navigation and shell components
│   │   ├── legal/                  # Legal and policy content components
│   │   ├── media/                  # Media preview and upload components
│   │   ├── notifications/          # Browser notification permission and sync manager
│   │   ├── onboarding/             # Onboarding shared widgets
│   │   ├── tutorial/               # Driver.js tutorial overlays and helpers
│   │   └── ui/                     # Base UI primitives (Dialog, Button, Input, Dropdown, Toaster, etc.)
│   ├── hooks/                      # Custom React Query & domain hooks organized by feature
│   │   ├── addresses/
│   │   ├── advertisement/
│   │   ├── auth/
│   │   ├── billing/
│   │   ├── jobs/
│   │   ├── notifications/
│   │   ├── onboarding/
│   │   ├── report-issue/
│   │   ├── reviews/
│   │   ├── settings/
│   │   ├── user/
│   │   └── wallet/
│   ├── lib/                        # Utilities, Axios instance, response parsers, and Zod schemas
│   │   └── schemas/                # Form validation schemas
│   ├── providers/                  # Root application providers (Redux, React Query, Toaster, etc.)
│   ├── routes/                     # Route constants and navigation helpers
│   ├── services/                   # Feature-based API service modules (auth, job, billing, user, etc.)
│   ├── store/                      # Redux store configuration and slices
│   │   └── slices/
│   ├── styles/                     # Additional style definitions
│   └── types/                      # Shared TypeScript type definitions
├── components.json                 # shadcn/ui configuration
├── next.config.ts                  # Next.js configuration (React Compiler & Turbopack)
├── postcss.config.mjs              # PostCSS / Tailwind CSS v4 configuration
├── tsconfig.json                   # TypeScript compiler configuration (`@/*` path alias)
└── package.json                    # Project dependencies and npm scripts
```

---

## Getting Started

### Prerequisites

- **Node.js** (v20 or later recommended)
- **npm** (or compatible package manager)

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd Nexa-Home-Service-Provider
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables in `.env` (or `.env.local`) at the project root:
   ```env
   NEXT_PUBLIC_API_URL="https://api.staging.nexahomeapp.com"

   # Optional Firebase overrides (defaults are configured in src/lib/)
   NEXT_PUBLIC_FIREBASE_API_KEY=""
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=""
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=""
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=""
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=""
   NEXT_PUBLIC_FIREBASE_APP_ID=""
   NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=""
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Next.js development server. |
| `npm run build` | Creates an optimized production build. |
| `npm run start` | Runs the compiled production server. |
| `npx tsc --noEmit` | Runs TypeScript type checking without emitting files. |

---

## Architecture & Conventions

- **API & Service Layer (`src/services/` + `src/lib/axios.ts`)**: All backend requests go through the configured Axios instance (`API`) with centralized auth token handling and error normalization.
- **Response Parsing (`src/lib/parse-*.ts`)**: Dedicated response parsers normalize backend payloads into strongly typed frontend models (`src/types/`).
- **Server & Client State**:
  - **TanStack React Query** handles server state, caching, infinite pagination (e.g., notifications), and optimistic mutations.
  - **Redux Toolkit** (`src/store/slices/auth-slice.ts`) manages authenticated session and user profile state, synchronized with cookies via `AuthHydrator` and `CurrentUserSync`.
- **Path Aliases**: `@/*` resolves to `./src/*` as configured in `tsconfig.json`.
- **React Compiler**: Enabled in `next.config.ts` (`reactCompiler: true`) alongside Next.js 16 App Router.
