# Expense Tracker

## Overview

A personal expense tracking application with a Telegram bot integration. Users can log expenses via Telegram messages using natural language (e.g., "Coffee 4.50" or "Lunch 15 food"), and view their spending data through a web dashboard with charts and statistics. The system supports optional Google Sheets synchronization for backup/export purposes.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state and caching
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming (supports dark mode)
- **Charts**: Recharts for data visualization (pie charts, bar charts)
- **Build Tool**: Vite with path aliases (`@/` for client source, `@shared/` for shared code)

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Runtime**: Node.js with tsx for TypeScript execution
- **API Pattern**: REST endpoints defined in `shared/routes.ts` with Zod schemas for validation
- **Bot Integration**: node-telegram-bot-api for Telegram bot functionality with polling mode
- **Database ORM**: Drizzle ORM with PostgreSQL dialect

### Data Storage
- **Primary Database**: PostgreSQL accessed via Drizzle ORM
- **Schema Location**: `shared/schema.ts` contains table definitions and Zod validation schemas
- **Key Entity**: `expenses` table with fields for amount, description, category, raw message, date, and sync tracking columns

### Project Structure
- `client/` - React frontend application
- `server/` - Express backend with API routes and bot logic
- `shared/` - Shared TypeScript types, schemas, and route definitions
- `migrations/` - Drizzle database migrations (output directory)

### Build System
- Development: Vite dev server with HMR, proxied through Express
- Production: Vite builds to `dist/public`, esbuild bundles server to `dist/index.cjs`
- Database: `npm run db:push` uses drizzle-kit to sync schema

## External Dependencies

### Database
- **PostgreSQL**: Primary data store, connection via `DATABASE_URL` environment variable
- **Drizzle Kit**: Schema management and migrations

### Third-Party Integrations
- **Telegram Bot API**: Requires `TG_BOT_TOKEN` environment variable for bot functionality
- **Google Sheets API** (Optional): Requires `GOOGLE_SHEET_ID` and either `GOOGLE_SERVICE_ACCOUNT_CREDENTIALS` (JSON) or `GOOGLE_API_KEY` for spreadsheet sync

### Environment Variables
- `DATABASE_URL` - PostgreSQL connection string (required)
- `TG_BOT_TOKEN` - Telegram bot token (optional, bot disabled without it)
- `GOOGLE_SHEET_ID` - Google Sheets spreadsheet ID (optional)
- `GOOGLE_SERVICE_ACCOUNT_CREDENTIALS` - Service account JSON for write access (optional)
- `GOOGLE_API_KEY` - API key for read-only access to public sheets (optional)