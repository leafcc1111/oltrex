# OLTREX
### Architectural Planning & Construction Collaboration Platform

**OLTREX** is a web-based platform designed to simplify residential construction planning and improve collaboration between homeowners and construction professionals.

It provides a structured environment where homeowners can create and publish construction projects, discover contractors, and receive quotations. Contractors can create professional profiles, explore available projects, and submit quotations.

**Live Website:** https://oltrex.pages.dev

---

## Problem Statement

Planning and managing residential construction can involve fragmented communication, difficulty finding reliable contractors, and a lack of structured project coordination.

OLTREX aims to bring these activities into one digital platform, making it easier for homeowners and contractors to connect and collaborate.

## Key Features

### For Homeowners
- Account registration and authentication.
- Homeowner profile management.
- Residential construction project creation.
- Project publishing to the marketplace.
- Contractor discovery.
- Receiving and reviewing contractor quotations.

### For Contractors
- Contractor account registration and profile management.
- Professional information and specialization management.
- Project marketplace access.
- Browsing available construction projects.
- Submitting quotations for projects.

### Platform Features
- Secure account-based access.
- Responsive user interface.
- Project and quotation workflows.
- Supabase-backed application services.
- Downloadable project report.

## Technology Stack

| Technology | Purpose |
|---|---|
| React | User interface |
| TypeScript | Application development |
| Vite | Development and build tooling |
| Supabase | Authentication and backend services |
| Cloudflare Pages | Hosting and deployment |

## Project Architecture

OLTREX uses a frontend application built with React and TypeScript, connected to Supabase backend services.

The application is built using Vite and deployed through Cloudflare Pages.

## Getting Started

### Prerequisites
- Node.js
- npm
- A Supabase project with the required application configuration

### Installation

Clone the repository:

```bash
git clone https://github.com/leafcc1111/oltrex.git
```

Navigate into the project directory:

```bash
cd oltrex
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

To create a production build:

```bash
npm run build
```

**Configuration:** Set up the required Supabase environment variables before running the application. Never commit private API keys or secrets to the repository.

## Deployment

OLTREX is hosted using **Cloudflare Pages**.

The production deployment is connected to the GitHub `main` branch, with automatic deployments enabled.

**Production URL:** https://oltrex.pages.dev

## Repository

**GitHub:** https://github.com/leafcc1111/oltrex

## Project Status

OLTREX is developed as a submission MVP, with its primary focus on homeowner workflows, contractor discovery, project publishing, and quotation management.

---

*OLTREX — Connecting homeowners and construction professionals through a simpler digital experience.*
