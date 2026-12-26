# AntCrowd Engineering Case Study

> **Live Platform:** [antcrowd.vercel.app](https://antcrowd.vercel.app)  
> **Mobile Companion:** [github.com/bini576/AntCrowdResearcher](https://github.com/bini576/AntCrowdResearcher)  
> **Team:** Built equally by Biniyam Ademasu Afework (`@bini576`), Zulkifl Seid (`@zulkifl-seid`), and Abela Alemu (`@Abela8767`) as our B.Sc. Cyber Security Capstone Graduation Project at Bahir Dar University.

---

## 1. Problem & Security Architecture Goals

Organizations conducting continuous security assessments often juggle separate tools for Vulnerability Disclosure Programs (VDP), Penetration Testing as a Service (PTaaS), bug bounties, secure code review, compliance tracking, and security training. AntCrowd unifies these security collaboration workflows under role-based access control (RBAC) and first-party session management.

## 2. Multi-Service Cloud Architecture ($0 Free-Tier Production Deployment)

| Layer | Technology | Count & Role |
| :--- | :--- | :--- |
| **Edge Proxy & Portals** | Vercel Hobby + Vite/React | 15 deployed SPAs (Main Portal, Admin Console, and 13 module/workspace apps) using Traefik-parity `/api/*` rewrites |
| **Backend APIs** | Node.js, Go, Python FastAPI (Render) | 12 active backend services: Auth (Node.js), VDP / Pen / Pen-Researcher / Code / Trust Center (Go), Bug Bounty / AI Red Team / Challenge / Training / Security Trust / GRC (FastAPI) |
| **Database** | Neon Postgres | 12 logical databases under TLS (`?sslmode=require`) |
| **Object Storage** | Backblaze B2 S3 | Private bucket (`antcrowd-vdp`) with bucket-scoped key handling |
| **Transactional Email** | Brevo SMTP | Verification & authentication email relay (`smtp-relay.brevo.com:587`) |
| **Mobile Companion** | Expo / React Native (`AntCrowdResearcher`) | Researcher triage, report browsing, and VDP submission workflows wired to `/api/*` |

## 3. Key Security & Engineering Trade-Offs

- **First-Party Session Cookies Over Cross-Origin Tokens:** Instead of exposing cross-origin `SameSite=None` JWT storage across multiple Render hosts, Vercel rewrites mirror local Traefik keep-prefix (`/api/vdp/*`, `/api/trust-center/*`) and strip-prefix routes so `antcrowd_session` stays `HttpOnly`, `Secure`, and `SameSite=Lax`.
- **Shared Session Introspection:** Downstream Go and FastAPI services validate incoming sessions against `auth-service` (`AUTH_SERVICE_INTROSPECT_URL` + `INTERNAL_SERVICE_TOKEN`), keeping identity enforcement centralized.
- **Scoped Object Storage Startup:** `services/vdp-service/storage/minio.go` skips `MakeBucket` on `BucketExists` errors when authenticating with bucket-scoped Backblaze B2 application keys rather than crashing at startup.
- **Free-Tier Resource Boundaries:** ClamAV and Juice Shop optional containers are intentionally omitted from the 512 MB Render free-tier configuration to preserve stability.

## 4. Verification Summary

- Verified `/ready` HTTP 200 and live SPA bundle responses across deployed Render backends and Vercel portals (`https://antcrowd.vercel.app/`).
- Verified Python FastAPI modules compile cleanly (`python -m compileall -q ...`).
- Configured CI validation in [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) covering `render.yaml`, all `vercel.json` manifests, frontend Vite builds, Go service builds/tests, and Python syntax checks.
