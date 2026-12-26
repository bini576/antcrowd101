# AntCrowd — Crowdsourced Security, VDP, Pentesting & Compliance Platform

[![Live Demo](https://img.shields.io/badge/Live%20App-antcrowd.vercel.app-amber?style=flat&logo=vercel)](https://antcrowd.vercel.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-22-green?logo=node.js)](services/auth-service)
[![Go](https://img.shields.io/badge/Go-1.22+-00ADD8?logo=go)](services/vdp-service)
[![Python](https://img.shields.io/badge/Python-3.11+-yellow?logo=python)](services/GRC-service)
[![React](https://img.shields.io/badge/Frontend-React%20%7C%20Vite-61DAFB?logo=react)](frontend)

> **AntCrowd** is a multi-tenant, polyglot microservices platform for crowdsourced penetration testing, vulnerability disclosure (VDP), bug bounty programs, AI red-teaming, secure code review, security training, and GRC compliance. Built across **Go, Node.js, Python (FastAPI), and React/Vite**, with a companion **Expo React Native** researcher mobile app.

---

## Live Production Deployment

- **Main Portal & Edge Proxy**: [https://antcrowd.vercel.app](https://antcrowd.vercel.app)
- **Admin Console**: [https://antcrowd.vercel.app/admin/](https://antcrowd.vercel.app/admin/)
- **Code Security Workspace**: [https://antcrowd.vercel.app/workspace/code/](https://antcrowd.vercel.app/workspace/code/)
- **Organization & Researcher Workspaces**: `/workspace/vdp/*`, `/workspace/bug-bounty/`, `/workspace/ai-redteam/`, `/workspace/challenge/`, `/workspace/training/*`, `/workspace/trust-admin/`, `/workspace/trust-org/`, `/workspace/pen/org/`

> **Free-Tier Cold Start Note:** Backend microservices run on Render's free tier and automatically sleep after ~15 minutes of inactivity. The main portal includes an automatic API wake-up check (`PlatformWakeBanner`), and the first request after idle may take 20–45 seconds while containers spin up.

---

## Production Cloud Architecture

```text
                    ┌──────────────────────────────────────────┐
                    │      Vercel Edge Same-Origin Proxy       │
                    │         https://antcrowd.vercel.app      │
                    │  • First-party HttpOnly/SameSite cookies │
                    │  • /api/* -> 12 Render Docker APIs       │
                    │  • /workspace/* & /admin/* -> 14 SPAs    │
                    └────────────────────┬─────────────────────┘
                                         │ HTTPS
       ┌─────────────────────────────────┼─────────────────────────────────┐
       ▼                                 ▼                                 ▼
┌──────────────────────┐      ┌──────────────────────┐      ┌──────────────────────┐
│     Auth Service     │      │    Go Services (5)   │      │ Python FastAPI (6)   │
│   Node.js / Express  │      │ • vdp & pen          │      │ • bug-bounty         │
│   JWT + 2FA + CSRF   │◄─────┤ • pen-researcher     │◄─────┤ • ai-redteam         │
│   Brevo SMTP Relay   │      │ • code & trust-ctr   │      │ • challenge          │
└──────────┬───────────┘      └──────────┬───────────┘      │ • training           │
           │                             │                  │ • security-trust     │
           │                             │                  │ • grc-service        │
           │                             │                  └──────────┬───────────┘
           └─────────────────────────────┼─────────────────────────────┘
                                         ▼
              ┌─────────────────────────────────────────────────────┐
              │              Managed Cloud Persistence              │
              │  • Neon Postgres (11 isolated databases, TLS/SSL)   │
              │  • Backblaze B2 S3 (private evidence bucket)        │
              │  • Brevo SMTP (TLS email verification & 2FA OTPs)   │
              └─────────────────────────────────────────────────────┘
```

---

## Microservices & Frontends

### Backend APIs (12 Active Services on Render)

| Service | Runtime | Port | Database | Key Responsibilities |
|---|---|---|---|---|
| **Auth Service** | Node.js / Express | `8080` | `auth_db` | Centralized auth, CSRF tokens, email verification, TOTP/email 2FA, session introspection, RBAC |
| **VDP Service** | Go / Gin | `8001` | `vdp` | Vulnerability disclosure intake, triage workflows, SLA escalation, Backblaze B2 S3 attachments |
| **Pen-Testing Service** | Go (`net/http`) | `8002` | `pen_db` | Penetration test engagements, researcher applications, findings, leaderboard & payouts |
| **Pen Researcher API** | Go (`net/http`) | `8087` | `pen_db` | Researcher-facing pen-testing API (`/api/pen-researcher`) for web & mobile clients |
| **Code Review Service** | Go (`net/http`) | `8080` | `code_db` | Code audit requests, compliance summary, notification and reviewer workflows |
| **Trust Center** | Go (`net/http`) | `8009` | `trust_center_db` | Public demo requests and trust-center submission intake |
| **Bug Bounty Service** | Python / FastAPI | `8005` | `bug_bounty_db` | Scoped bounty programs, researcher joins, submission scoring, payout tracking |
| **AI Red Team Service** | Python / FastAPI | `8004` | `ai_redteam_db` | Model safety testing programs, attack vector reports, nmap/endpoint checks |
| **Challenge Service** | Python / FastAPI | `8003` | `challenge_db` | Security labs, CTF flag verification, gamified researcher rankings |
| **Training Service** | Python / FastAPI | `8000` | `training_service` | Organization security training modules and completion tracking |
| **Security Trust** | Python / FastAPI | `8000` | `security_trust_db` | Enterprise trust portal content, certifications, access-request approvals |
| **GRC Service** | Python / FastAPI | `8000` | `grc_db` | Governance, risk registers, security controls, and compliance mapping |

### Web Frontends (Vercel)

- **Main Portal (`./frontend`)**: Marketing site, unified Auth/2FA flows, Researcher/Org dashboards, and Vercel Edge reverse proxy (`frontend/vercel.json`).
- **Admin Console (`./services/admin-service/frontend`)**: Platform-admin oversight across all services (`/admin/`).
- **Scoped Workspaces**: Dedicated Vite/React SPAs for Code Review, VDP (Org & Researcher), Pen Testing (Org, Internal, External), Training (Org & Researcher), Bug Bounty, AI Red Team, Challenge, and Trust Center.
- **Mobile Companion (`AntCrowdResearcher`)**: Expo / React Native mobile app for security researchers ([bini576/AntCrowdResearcher](https://github.com/bini576/AntCrowdResearcher)).

---

## Security & Session Architecture

1. **First-Party Session Cookies Over Edge Rewrites**: All `/api/*` calls travel through `frontend/vercel.json` on the same origin (`antcrowd.vercel.app`), keeping `antcrowd_session` (`HttpOnly`, `Secure`, `SameSite=Lax`) and `antcrowd_csrf` strictly first-party without third-party cookie rejection.
2. **Cross-Service Session Introspection**: Downstream Go and Python services validate incoming session cookies by calling `auth-service`'s `/session/introspect` endpoint authenticated with a shared `INTERNAL_SERVICE_TOKEN` (`x-internal-service-token`).
3. **CSRF & Secret Hygiene**: State-changing auth endpoints enforce double-submit CSRF tokens; production secrets are generated via Render Blueprint (`generateValue: true`) and never committed to Git.
4. **TLS Everywhere**: All Neon Postgres connections enforce `?sslmode=require`, Backblaze B2 uses `MINIO_USE_SSL=true`, and Brevo SMTP runs over TLS port `587`.

---

## Quick Start (Local Development)

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) & [Docker Compose](https://docs.docker.com/compose/)
- [Node.js](https://nodejs.org/) v20+ / [Go](https://golang.org/) 1.22+ / [Python](https://www.python.org/) 3.11+ (optional outside Docker)

### Run Full Stack Locally
```bash
git clone https://github.com/bini576/antcrowd101.git
cd antcrowd101

# Copy example env files
cp frontend/.env.example frontend/.env
cp infra/.env.example infra/.env
cp services/auth-service/.env.example services/auth-service/.env

# Launch Postgres, MinIO, Traefik/Vite & all backend services
docker compose up --build -d
docker compose ps
```

Local URLs:
- **Main Client Portal**: [http://localhost:3000](http://localhost:3000)
- **Admin Management Console**: [http://localhost:8089](http://localhost:8089)
- **MinIO Console**: [http://localhost:9001](http://localhost:9001) (`minio` / `minio123`)

---

## Contributors & Development Team

Built equally as a collaborative team project and Capstone Graduation Project at **Bahir Dar University**, Faculty of Computing, Department of Cyber Security:

- **Biniyam Ademasu Afework** ([@bini576](https://github.com/bini576)) — Co-Creator & Full-Stack / Security Engineer
- **Zulkifl Seid** ([@zulkifl-seid](https://github.com/zulkifl-seid)) — Co-Creator & Full-Stack / Security Engineer
- **Abela Alemu** ([@Abela8767](https://github.com/Abela8767)) — Co-Creator & Full-Stack / Security Engineer

---

## Engineering Case Study & Live Screenshots

- Read the technical case study in [`docs/CASE_STUDY.md`](docs/CASE_STUDY.md) covering the 12-service Render topology, 15 Vercel SPAs, first-party cookie proxy routing, and Neon + Backblaze B2 integration.
- CI configuration is located at [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

| AntCrowd Main Portal | Admin Console |
| :---: | :---: |
| ![AntCrowd Home](docs/screenshots/antcrowd-home.png) | ![AntCrowd Admin](docs/screenshots/antcrowd-admin.png) |

---

## License

This project is licensed under the [MIT License](LICENSE).
