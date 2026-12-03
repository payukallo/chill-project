# Chill — Movie & Series Streaming Platform

![React](https://img.shields.io/badge/React-TypeScript-61DAFB?logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![Database](https://img.shields.io/badge/Database-TiDB-4479A1)
![Vercel](https://img.shields.io/badge/Deployment-Vercel-black?logo=vercel)
![Status](https://img.shields.io/badge/Production-Accepted%20with%20limitations-success)

Chill is a full-stack movie and series streaming application built with React, TypeScript, Node.js, and Express. It combines a responsive streaming interface with persistent user data, catalog administration, subscription-based access control, and secure media delivery.

The project is designed as a portfolio and demonstration application, with a production deployment and a documented security and functional testing process.

**Live demo:** [chill-project-swart.vercel.app](https://chill-project-swart.vercel.app/)\
**Repository:** [payukallo/chill-project](https://github.com/payukallo/chill-project)\
**Design:** [Chill 1.0 — Figma](https://www.figma.com/design/G9OCq6LLzIyRD8v8swHXSb/Chill-1.0--Copy-?node-id=3-7)\
**Last documented acceptance:** December 3, 2026 · commit `38ff3d4`

> Production acceptance covers the agreed demonstration and limited-use scope. Subscription payments are simulated; this is not yet a commercial paid streaming service.

## Table of Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Database](#database)
- [API Overview](#api-overview)
- [Security](#security)
- [Watch History and Playback](#watch-history-and-playback)
- [Deployment](#deployment)
- [Testing and Production Acceptance](#testing-and-production-acceptance)
- [Known Limitations](#known-limitations)
- [Roadmap](#roadmap)

## Features

### Streaming experience

- Browse movies and series, including new releases, trending titles, top-rated content, and free content.
- Search the combined movie and series catalog on Home, or search dedicated Movie and Series catalogs.
- Filter by genre, release year, and premium availability; sort supported catalog fields.
- View media details, recommendations, and episode lists through content popups.
- Play movies and individual series episodes.
- Resume unfinished playback using Continue Watching.
- Track viewing progress and completed content across sessions.
- Maintain a persistent, account-specific My List.
- Use responsive desktop and mobile layouts.

### Account management

- Register and sign in with JWT-based authentication.
- Verify email addresses and request verification emails again.
- Reset forgotten passwords using expiring, single-use links.
- Update profile information, avatar, password, and email address.
- Confirm sensitive email changes using the current password.
- Invalidate previous login sessions through single-device session versioning.
- Handle expired or invalid sessions centrally in the frontend HTTP client.

### Subscriptions and premium content

- Browse subscription packages and view subscription status.
- Distinguish free and premium content.
- Enforce premium playback authorization on the backend.
- Issue signed playback URLs only through authorized playback flows.
- Demonstrate subscription activation through a simulated payment flow.

### Administration

- Restrict catalog management to authorized administrators.
- Create, edit, and delete movie and series records.
- Manage series episodes and media metadata.
- Upload media through Cloudflare R2 integration with upload validation.
- Search and filter movies or series independently in the Admin interface.
- Keep the full administrative catalog visible below filtered search results.
- Refresh catalog data after administrative operations.

## Technology Stack

| Layer               | Technologies                           |
| ------------------- | -------------------------------------- |
| Frontend            | React, TypeScript, Vite, CSS           |
| Routing             | React Router                           |
| State management    | Zustand, React hooks                   |
| HTTP client         | Axios                                  |
| Backend             | Node.js, Express                       |
| Database            | TiDB Serverless (MySQL-compatible SQL) |
| Authentication      | JWT, bcrypt, session versioning        |
| Rate limiting       | Upstash Redis                          |
| Media storage       | Cloudflare R2                          |
| Transactional email | Brevo SMTP, Nodemailer                 |
| Deployment          | Vercel                                 |
| Version control     | Git, GitHub                            |

## Architecture

```mermaid
flowchart TD
    U[User or Administrator] --> F[React + TypeScript Frontend]
    F -->|HTTPS / API requests| B[Express REST API]
    B --> A[Authentication and Authorization]
    B --> L[Rate Limiting and Validation]
    B --> S[Application Services]
    A --> D[(TiDB Serverless)]
    L --> R[(Upstash Redis)]
    S --> D
    S --> O[Cloudflare R2]
    S --> E[Brevo SMTP]
    O -->|Authorized signed playback URL| F
```

The frontend and backend are deployed through Vercel. The backend remains responsible for authentication, authorization, subscription checks, database operations, and controlled access to private media. Client-side route guards improve navigation and user experience but do not replace server-side authorization.

## Project Structure

The following is a simplified view of the repository rather than an exhaustive directory listing.

```text
chill-project/
├── api/
│   └── index.js             # Vercel API entry point
├── src/
│   ├── assets/              # Images, icons and CSS
│   ├── components/          # Shared UI, catalog, player and admin components
│   │   ├── admin/
│   │   ├── hooks/
│   │   ├── type/
│   │   └── utils/
│   ├── layouts/             # Navigation and footer
│   ├── login-regis/         # Authentication form components
│   ├── pages/               # Application routes and screens
│   ├── services/            # API and playback-related services
│   └── stores/              # Zustand state stores
├── server/
│   ├── controllers/        # Request handling
│   ├── middlewares/        # Authentication, authorization, rate limits
│   ├── models/             # Database access
│   ├── routes/             # REST API routing
│   ├── services/           # Business logic and external integrations
│   ├── utils/              # Shared backend utilities
│   ├── db.js               # Database connection
│   ├── server.js           # Express application
│   ├── package.json
│   └── package-lock.json
├── package.json
├── package-lock.json
├── vercel.json
└── README.md
```

## Getting Started

### Prerequisites

- Git, Node.js, and npm. Node.js 24.x was the documented production runtime.
- A MySQL-compatible development database with the project's schema.
- Development credentials for the external services required by the features being tested.

### 1. Clone and install dependencies

```bash
git clone https://github.com/payukallo/chill-project.git
cd chill-project
npm ci
cd server
npm ci
cd ..
```

### 2. Configure the environment

Create a local `.env` in the frontend root and a separate backend environment file in `server/`. See [Environment Variables](#environment-variables). Use isolated development services and replace all placeholders before starting the application.

### 3. Prepare the database

Obtain an authorized schema export or migration set for the matching application version and initialize a separate development database. No tracked `.sql` files or `.env.example` were found in the documentation audit. A fresh clone alone is therefore not sufficient to initialize the database. See [Database](#database).

### 4. Run the application

Terminal 1 — backend:

```bash
cd server
npm start
```

Terminal 2 — frontend (repository root):

```bash
npm run dev
```

Example local addresses: frontend `http://localhost:5173`, backend `http://localhost:5000`, API `http://localhost:5000/api`. Actual ports depend on configuration. Keep the frontend origin and API base URL consistent.

### 5. Build and validate

```bash
npm run build
./node_modules/.bin/tsc --noEmit --incremental false --project tsconfig.app.json
npm run lint
npm run preview
```

The build script runs `vite build`; type checking is separate. Lint is available but is not claimed to have passed the final acceptance run. The backend `npm test` script is a failing placeholder, not an automated test suite.

Optional dependency checks:

```bash
npm audit
(cd server && npm audit)
```

Review dependency upgrades before applying them.

## Environment Variables

The following names were identified from the application source, except the two Upstash settings, which are the standard configuration for the observed `Redis.fromEnv()` initialization. The example values are illustrative development settings, not an export of production configuration. Confirm accepted values and defaults in the source before enabling optional features.

Frontend `.env`:

```dotenv
VITE_API_URL=http://localhost:5000/api
```

Backend `server/.env` (example only):

```dotenv
PORT=5000
FRONTEND_URL=http://localhost:5173
EMAIL_VERIFICATION_ORIGIN=http://localhost:5173
DB_HOST=localhost
DB_PORT=3306
DB_USER=your_dev_db_user
DB_PASSWORD=your_dev_db_password
DB_NAME=your_dev_db_name
DB_SSL=false
JWT_SECRET=replace_with_a_strong_random_secret
JWT_EXPIRES_IN=your_supported_token_lifetime
UPSTASH_REDIS_REST_URL=your_dev_redis_url
UPSTASH_REDIS_REST_TOKEN=your_dev_redis_token
R2_ENDPOINT=your_dev_r2_endpoint
R2_REGION=your_r2_region
R2_ACCESS_KEY_ID=your_dev_access_key_id
R2_SECRET_ACCESS_KEY=your_dev_secret_access_key
R2_IMAGES_BUCKET=your_dev_images_bucket
R2_IMAGES_PUBLIC_URL=your_dev_images_public_url
R2_VIDEOS_BUCKET=your_dev_private_videos_bucket
SMTP_HOST=your_smtp_host
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_dev_smtp_user
SMTP_PASS=your_dev_smtp_password
SMTP_FROM_EMAIL=sender@example.com
SMTP_FROM_NAME=Chill
PAYMENT_SIMULATION_ENABLED=false
PAYMENT_SIMULATION_DB=your_dev_db_name
CRON_SECRET=replace_with_a_strong_random_secret
R2_CLEANUP_DELETE_ENABLED=false
# R2_CLEANUP_MODE: consult supported non-destructive values in source.
```

- `DB_SSL` must be configured appropriately for TiDB Cloud TLS; the local example is not a production recommendation.
- `EMAIL_VERIFICATION_ORIGIN` controls the account email link origin; verify it against the frontend deployment.
- `R2_CLEANUP_MODE` and `R2_CLEANUP_DELETE_ENABLED` govern cleanup behavior. Do not run cleanup against production objects during development; verify the actual configuration before scheduling it.
- `VERCEL` and `import.meta.env.DEV` are platform/build runtime indicators, not manually configured secrets.
- Keep simulated payments disabled unless deliberately testing against an isolated database.
- Never commit `.env` files or credentials. `VITE_` variables are exposed to the browser and must never contain secrets.

## Database

Production uses TiDB Serverless (MySQL-compatible SQL). The following 16 table names were identified in model and service SQL references; this is not a complete schema export or a live schema audit.

| Table                       | Purpose                                                                    |
| --------------------------- | -------------------------------------------------------------------------- |
| `users`                     | Accounts, password hashes, roles, session version and account verification |
| `media_new`                 | Shared media metadata                                                      |
| `movies_new`                | Movie details                                                              |
| `series_new`                | Series details                                                             |
| `episodes_new`              | Series episodes                                                            |
| `genres`                    | Genre definitions                                                          |
| `media_genres`              | Media-to-genre relationships                                               |
| `movie_recommendations_new` | Movie recommendations                                                      |
| `my_list_new`               | Account-specific saved media                                               |
| `packages`                  | Subscription packages                                                      |
| `user_subscriptions`        | User subscription state                                                    |
| `watch_history`             | User/media/episode progress and completion                                 |
| `watch_progress_sessions`   | Playback session and sequence tracking                                     |
| `r2_cleanup_candidates`     | Storage cleanup candidates                                                 |
| `r2_cleanup_lock`           | Cleanup coordination                                                       |
| `r2_verified_uploads`       | Verified upload tracking                                                   |

Use a development database, not production, for schema initialization and destructive tests. SQL reference scanning can miss tables accessed dynamically or through other modules.

## API Overview

The following routes were identified from Express route registrations. This is a route inventory, not a full request/response contract. Consult `server/routes/` and the controllers for payloads, validation, and error responses.

Authenticated requests use `Authorization: Bearer <token>`. Administrative endpoints additionally enforce the administrator role.

### Account and authentication

| Method | Endpoint                         | Access / purpose                                        |
| ------ | -------------------------------- | ------------------------------------------------------- |
| POST   | `/api/users/register`            | Public, rate limited                                    |
| POST   | `/api/users/login`               | Public, IP and identity limits                          |
| POST   | `/api/users/forgot-password`     | Public, IP and email limits                             |
| POST   | `/api/users/reset-password`      | Public, rate limited, valid reset token required        |
| POST   | `/api/users/verify-email`        | Public, rate limited, valid verification token required |
| POST   | `/api/users/resend-verification` | Public route, IP and email limits                       |
| GET    | `/api/users/profile`             | Authenticated                                           |
| PATCH  | `/api/users/profile`             | Authenticated; conditional email-change limits          |
| PATCH  | `/api/users/change-password`     | Authenticated, account rate limit                       |
| PATCH  | `/api/users/profile/avatar`      | Authenticated, avatar upload middleware                 |
| GET    | `/api/users/admin-test`          | Admin only                                              |

### Catalog

| Method | Endpoint                | Access |
| ------ | ----------------------- | ------ |
| GET    | `/api/movies`           | Public |
| GET    | `/api/movies/:id`       | Public |
| GET    | `/api/movies/admin`     | Admin  |
| GET    | `/api/movies/admin/:id` | Admin  |
| POST   | `/api/movies`           | Admin  |
| PUT    | `/api/movies/:id`       | Admin  |
| DELETE | `/api/movies/:id`       | Admin  |
| GET    | `/api/series`           | Public |
| GET    | `/api/series/:id`       | Public |
| GET    | `/api/series/admin`     | Admin  |
| GET    | `/api/series/admin/:id` | Admin  |
| POST   | `/api/series`           | Admin  |
| PUT    | `/api/series/:id`       | Admin  |
| DELETE | `/api/series/:id`       | Admin  |

### My List and watch history

| Method | Endpoint                               | Access / purpose                        |
| ------ | -------------------------------------- | --------------------------------------- |
| GET    | `/api/my-list`                         | Authenticated list                      |
| POST   | `/api/my-list`                         | Authenticated add                       |
| DELETE | `/api/my-list`                         | Authenticated removal                   |
| GET    | `/api/watch-history`                   | Authenticated Continue Watching         |
| GET    | `/api/watch-history/progress`          | Authenticated saved progress            |
| POST   | `/api/watch-history/sessions`          | Authenticated session registration      |
| POST   | `/api/watch-history/sessions/progress` | Authenticated sequenced progress update |

### Subscriptions and playback

| Method | Endpoint                              | Access / purpose                              |
| ------ | ------------------------------------- | --------------------------------------------- |
| GET    | `/api/subscriptions/packages`         | Public package catalog                        |
| GET    | `/api/subscriptions/me`               | Authenticated subscription status             |
| POST   | `/api/subscriptions`                  | Authenticated pending subscription            |
| POST   | `/api/subscriptions/simulate-payment` | Authenticated, simulation guard               |
| GET    | `/api/playback/:mediaId`              | Authenticated, backend playback authorization |

### Uploads and scheduled maintenance

| Method | Endpoint                | Access / purpose                                  |
| ------ | ----------------------- | ------------------------------------------------- |
| POST   | `/api/uploads/presign`  | Admin only, prepare upload                        |
| POST   | `/api/uploads/complete` | Admin only, complete upload verification          |
| GET    | `/api/cron/r2-cleanup`  | Cron authorization, scheduled storage maintenance |

The server also registers `GET /` outside the `/api` prefix. Catalog filtering uses validated query parameters and allowlisted sort fields and directions. Do not invoke the cleanup endpoint merely to check connectivity.

## Security

The application implements layered controls across frontend, API, database, and storage:

- Password hashing with bcrypt and input validation.
- JWT authentication and database-backed session version checks to invalidate old sessions.
- Server-side role-based access control for administrator operations.
- Email verification and password reset tokens stored as hashes, with expiry and single-use enforcement.
- IP-, identity-, and account-based rate limiting backed by Upstash Redis, including tested fail-closed behavior.
- Client IP handling, CORS restrictions, and centralized error handling.
- Parameterized catalog queries and allowlisted sorting options.
- Account-scoped My List and watch history operations.
- Backend premium entitlement checks and signed media playback URLs.
- R2 upload validation and authorization checks for scheduled cleanup.
- Frontend route guards, centralized HTTP error handling, and stale-request protection.

These controls were evaluated within the documented testing scope. They do not constitute an independent security certification or a guarantee against all vulnerabilities.

## Watch History and Playback

Watch history is scoped to the authenticated user and the selected media or episode. Playback progress sessions use session identifiers and increasing sequence numbers to prevent stale or duplicate requests from overwriting newer progress.

The implementation supports:

- Resume from saved progress, including periodic progress updates.
- Separate tracking for movies and individual series episodes.
- Completion state and next-episode handling.
- Session takeover and rejection of outdated progress writers.
- Replay handling for completed media.
- Server-side premium authorization before protected playback.

The persistence model includes `watch_history` and `watch_progress_sessions`, with a unique user/media/episode history key. Playback authorization and progress validation remain backend responsibilities.

## Deployment

Production is hosted on Vercel with TiDB Serverless, Upstash Redis, Cloudflare R2, and Brevo SMTP integrations.

1. Connect the GitHub repository to the Vercel project.
2. Configure the required production environment variables securely.
3. Preserve the repository's routing and build configuration in `vercel.json`.
4. Configure database TLS, CORS, storage permissions, and scheduled maintenance settings.
5. Deploy an approved commit and verify the active production deployment.
6. Run targeted smoke and regression checks for the affected functionality.

The final documented deployment used the `main` branch, Node.js 24.x, and the Singapore function region. The repository, remote branch, and active Vercel deployment were verified at commit `38ff3d4`.

Avoid manual production cleanup calls or destructive storage testing without an approved, isolated plan.

## Testing and Production Acceptance

**Acceptance date:** December 3, 2026\
**Application baseline:** `38ff3d4`\
**Decision:** Accepted with known limitations for portfolio, demonstration, and limited-use scope.

| Metric                                             |    Last documented result |
| -------------------------------------------------- | ------------------------: |
| Cumulative PASS checks                             |                       851 |
| Total recorded checks                              |                       853 |
| Historical FAIL checks                             |                         2 |
| Cumulative recorded PASS rate                      |                    99.77% |
| Including separately tracked additional regression |                 856 / 858 |
| Production testing checklist                       |     10 / 10 stages closed |
| Final acceptance checklist                         |   13 / 13 items completed |
| Targeted catalog/UI regression                     | 12 / 12 targets completed |
| Confirmed production bugs resolved                 |                     2 / 2 |
| Known open confirmed production bugs at acceptance |                         0 |
| Dependency vulnerabilities reported by last audit  |                         0 |

The cumulative figures are historical project records, combining static source reviews, integration tests, mock-based tests, manual runtime checks, visual checks, and deployment verification. They are not the output of a single automated test suite or a measurement of code coverage.

### Verified scope

| Area                             | Coverage                                                                                                    |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Authentication and authorization | Registration, login, email verification, password recovery, email change, session invalidation, role checks |
| Abuse protection                 | IP/identity/account limits, Redis namespace isolation, retry handling, fail-closed behavior                 |
| User data                        | My List isolation, watch history isolation, progress sequencing, session takeover                           |
| Catalog                          | Query validation, filtering, sorting, Admin search, combined Home search                                    |
| Premium content                  | Entitlement checks and protected playback flows                                                             |
| Production                       | Deployment, API smoke checks, SMTP delivery, cleanup of test data                                           |
| Frontend                         | Build, application TypeScript check, popups, responsive layout                                              |

The final change aligned the Series search popup with the top layout. Its source, TypeScript, local runtime, deployment, and focused production popup retest were checked. Actual episode playback and Admin write operations were not repeated for that final change; earlier runtime results and static reviews were retained as their baseline.

## Known Limitations

| Item                            | Status / next action                                                                                                                              |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Simulated subscription payments | Replace with verified server-side payment processing before commercial paid use.                                                                  |
| Destructive R2 cleanup mode     | Verify production configuration, add monitoring and safe deletion controls. Authorized production cleanup execution was not fully tested.         |
| Historical reset-token findings | Two historical checks found retained expired token fields. Expiry enforcement was reviewed; the exact token issuance history was not established. |
| Token lookup indexing           | Review query performance and indexing as the user base grows.                                                                                     |
| Playback URL consistency        | Standardize Series route parameters and explicit `noopener,noreferrer` window features.                                                           |
| Accessibility                   | Restore semantic heading elements where visual styling replaced them.                                                                             |
| Observability                   | Expand runtime and email delivery log coverage and alerting.                                                                                      |
| Data integrity verification     | Previous cleanup and integrity checks were scoped checks, not a complete byte-for-byte database backup comparison.                                |
| Test coverage                   | Expand repeatable automated regression tests and production-like isolated testing.                                                                |

## Roadmap

- [x] Core movie and series catalog
- [x] User authentication and account management
- [x] Administrator catalog management
- [x] Persistent My List and Continue Watching
- [x] Watch progress sessions and concurrency safeguards
- [x] Subscription demonstration and premium playback protection
- [x] Cloud database and R2 media integration
- [x] Email verification and password recovery
- [x] Distributed rate limiting and security hardening
- [x] Production deployment and scoped acceptance testing
- [ ] Production monitoring and observability
- [ ] Database backup and disaster recovery verification
- [ ] R2 cleanup safety and operational monitoring
- [ ] Performance and database optimization
- [ ] Real payment gateway integration
- [ ] Expanded automated tests and CI/CD quality gates
- [ ] Final operational and developer documentation

## Contributing

Use an isolated development environment, keep secrets out of version control, and validate only the affected functionality before deployment. Preserve existing security controls and review changes to authentication, authorization, payments, and destructive operations carefully.

## License and Media Rights

Consult the repository's license, if provided, for source code usage terms. Movie artwork, titles, and video assets may be subject to third-party rights; use only content you are authorized to distribute. The demonstration deployment does not establish commercial distribution rights.

---

Chill Project · Full-stack streaming application · Last documented production acceptance: December 3, 2026.
