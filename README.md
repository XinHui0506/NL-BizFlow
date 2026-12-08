# NL BizFlow

### An All-in-One Digital Business Platform for Small Businesses

NL BizFlow is an all-in-one digital business platform designed to help small businesses and individual entrepreneurs establish and manage their online presence more easily.

Unlike traditional business platforms that provide only a fixed online store, NL BizFlow allows users to **create and customise their own business websites using ready-made templates**, without needing advanced programming or web development skills.

Business owners can set up their own websites, select suitable templates, customise their business information, manage products and services, and publish their websites to reach customers online. This makes website creation more accessible, especially for small businesses that may not have the technical knowledge or budget to develop a website from scratch.

Beyond website creation, NL BizFlow integrates essential business operations into one platform. Customers can browse products and services, add items to their shopping cart, book appointments, and view their appointment history. Meanwhile, business owners can access a dedicated management interface to handle appointments, manage schedules, track service progress, process orders, prepare invoices, record sales, and review business performance.

## Key Features

**1. Build Your Own Business Website**

Users can create their own websites by choosing from available templates and customising the content to match their business identity. They can manage their website without having to build everything from scratch.

**2. Online Store & Service Management**

Business owners can showcase their products and services, manage product information, and provide customers with a convenient online shopping and service-booking experience.

**3. Online Appointment Booking**

Customers can book appointments online, while business owners can manage appointment requests and organise their schedules more efficiently.

**4. Dedicated Owner Management Dashboard**

Each business owner has a dedicated interface to manage daily operations, including appointments, orders, service progress, pricing, invoices, and sales records.

**5. Sales Tracking & Analytics**

Business owners can keep track of their sales activities and review business performance, helping them make better business decisions.

## What Makes NL BizFlow Different?

The main strength of NL BizFlow is that it does not simply provide businesses with a shared online marketplace. Instead, **it empowers each business to create and own its own customised website within one platform.**

Rather than requiring every entrepreneur to hire a developer or build a website independently, NL BizFlow provides an accessible starting point through ready-made templates and integrated management tools.

It brings website creation, customer interaction, appointment booking, and business management together in one ecosystem.

## Our Vision

NL BizFlow aims to make digital transformation more accessible to small businesses and individual entrepreneurs by reducing the technical and operational barriers to establishing an online business.

We envision a platform where anyone can create their own business website, connect with customers, and manage their business more efficiently — all in one place.

## Technology Stack

- **Framework:** [Next.js](https://nextjs.org) 16 (App Router, `cacheComponents`, Turbopack)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4 (via `@tailwindcss/turbopack`) with a shared design-token theme
- **Backend:** Firebase Authentication (Email/Password) + Cloud Firestore
- **Hosting:** Vercel

## Application Structure

The project hosts three distinct web interfaces:

| Interface | Route | Purpose |
|---|---|---|
| **Developer Web** | `/owner/dashboard`, `/owner/dashboard/builder` | Website creation, templates, content editing, products & services, CSV import, publishing |
| **Customer Webshop** | `/shop/[slug]/**` | Public storefront: browse products, cart, appointment booking, appointment history, customer sign-in |
| **Owner Login** | `/owner/login` | Shared owner authentication (business username + password) |

Both customers and business owners authenticate through one Firebase Auth instance; roles are separated by Firestore profile documents (`customers/{uid}` vs `businesses/{uid}`), enforced by security rules.

## Getting Started

### Prerequisites

- Node.js 18+
- A Firebase project with Email/Password authentication enabled and Firestore deployed

### Installation

```bash
git clone https://github.com/XinHui0506/NL-BizFlow.git
cd NL-BizFlow
npm install
```

### Environment Variables

Create a `.env.local` file in the project root (this file is gitignored and never committed):

```
NEXT_PUBLIC_FIREBASE_API_KEY=<your-api-key>
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=<your-auth-domain>
NEXT_PUBLIC_FIREBASE_PROJECT_ID=<your-project-id>
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=<your-storage-bucket>
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=<your-sender-id>
NEXT_PUBLIC_FIREBASE_APP_ID=<your-app-id>
```

### Run

```bash
npm run dev      # development server on http://localhost:3000
npm run build    # production build
npm start        # serve the production build
```

### Deploy Firestore Rules

Security rules are defined in [`firestore.rules`](firestore.rules). Deploy them with:

```bash
firebase deploy --only firestore:rules
```

## Known Limitations

- **Appointment bookings are currently stored in the customer's browser (localStorage)** — they are not yet visible to business owners or shared across devices. The bookings → Firestore migration is designed and planned; the booking submission code marks the integration point explicitly.
- The owner management modules (appointments, schedule, orders, invoices, sales analytics) are navigation placeholders pending that migration — the platform never displays fabricated data.
- Owner appointment/booking management assumes the booking backend described above.

## Roadmap

- [ ] Bookings → Firestore migration (server-side appointment records, owner visibility, atomic double-booking prevention)
- [ ] Owner Web: Appointment Management, Schedule Management, Service Progress Tracking
- [ ] Owner Web: Order Management, Final Service Pricing, Invoice Management
- [ ] Owner Web: Sales Records & Sales Analytics

## License

This project is developed as a hackathon/academic project.
