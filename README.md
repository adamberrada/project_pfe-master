# E-Learning Platform

Full-stack microservices e-learning platform with Next.js frontend and 7 Spring Boot microservices.

## Quick Start (Local Development)

```bash
# Terminal 1: Start all backend services
cd backend
mvn spring-boot:run -pl auth-service -am
# Then start each service in separate terminals

# Terminal 2: Start frontend
cd frontend
npm run dev
```

Open http://localhost:3000

## Production Deployment (Internet Access)

### 1. Get a domain and Cloudflare account

1. Sign up at https://dash.cloudflare.com (free)
2. Add your domain to Cloudflare and follow the DNS setup
3. Your domain is now managed by Cloudflare

### 2. Install cloudflared

```bash
# Windows (winget)
winget install cloudflare.cloudflared

# Or download from:
# https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
```

### 3. Authenticate and create tunnel

```cmd
cloudflared tunnel login
cloudflared tunnel create elearning-tunnel
cloudflared tunnel route dns elearning-tunnel YOUR_DOMAIN
```

### 4. Update configuration

Search and replace `YOUR_DOMAIN` across the project with your actual domain:
- `backend/*/src/main/resources/application.properties` (7 files)
- `backend/notification-service/.../SecurityConfig.java`
- `frontend/next.config.mjs`
- `cloudflared/config.yml`
- `start-all.bat`

### 5. Start everything

```cmd
# Set your OpenAI API key (optional — AI assistant feature)
set OPENAI_API_KEY=sk-your-key-here

# Run the startup script
start-all.bat
```

### 6. Access the app

Open `https://YOUR_DOMAIN` in any browser.

### Default Login Credentials

| Role | Email | Password |
|------|-------|----------|
| **Admin** | admin@elearning.com | admin123 |
| **Teacher** | jean.dupont@email.com | password123 |
| **Learner** | marie.martin@email.com | password123 |

New users can register at `https://YOUR_DOMAIN/register` (learner role only — teacher accounts are created/validated by admin).

### Quick Tunnel (Free, No Domain)

For testing without a custom domain, use a Cloudflare quick tunnel:

```cmd
cloudflared tunnel --url http://localhost:3000
```

This gives a random `https://RANDOM.trycloudflare.com` URL. You'll need to update CORS in each service's `application.properties` with the generated URL.

## Architecture

```
User Browser → Cloudflare Tunnel → localhost:3000 (Next.js)
                                         ↓
                                  Next.js Rewrites
                                         ↓
    ┌────────┬────────┬────────┬────────┬────────┬────────┬────────┐
    │ auth   │ course │  quiz  │ notif  │analytics│  ai   │platform│
    │ :8081  │ :8082  │ :8083  │ :8084  │ :8085  │ :8086 │ :8087  │
    └────┬───┴────┬───┴────┬───┴────┬───┴────┬───┴────┬───┴────┬───┘
         │        │        │        │        │        │        │
         └────────┴────────┴────────┴────────┴────────┴────────┘
                                │
                          MySQL :3306
                     (elearning_db, except H2 for analytics)
```

All backend services stay private on localhost. Only the Next.js frontend (port 3000) is exposed through Cloudflare Tunnel.

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS v4, Radix UI, Recharts
- **Backend**: Java 25, Spring Boot 4.0.6, Spring Security, JPA/Hibernate
- **Database**: MySQL 8.0 (analytics-service uses H2 in-memory)
- **Auth**: JWT Bearer tokens, role-based authorization
- **Deployment**: Cloudflare Tunnel

## Microservices

| Service | Port | Database | Purpose |
|---------|------|----------|---------|
| auth-service | 8081 | MySQL | Users, roles, JWT authentication |
| course-service | 8082 | MySQL | Courses, chapters, lessons, enrollments, Pomodoro |
| quiz-service | 8083 | MySQL | Quizzes, questions, attempts, scoring |
| notification-service | 8084 | MySQL | Notifications, SSE streaming, broadcasts |
| analytics-service | 8085 | H2 | Dashboards, reports, platform stats |
| ai-service | 8086 | none | AI chat, quiz generation, remediation (via OpenRouter) |
| platform-service | 8087 | MySQL | Contact messages, FAQ, legal pages, platform config |

## Known Issues

- **MySQL on Windows**: If MySQL won't start, run as Administrator:
  ```
  icacls "C:\ProgramData\MySQL\MySQL Server 8.0\Data" /grant "NT SERVICE\MySQL80":F /T
  ```
- **analytics-service**: Uses H2 in-memory — data resets on restart (expected)
- **AI service**: Requires `OPENAI_API_KEY` environment variable. Without it, the AI chat returns "Le service IA n'est pas configuré"
