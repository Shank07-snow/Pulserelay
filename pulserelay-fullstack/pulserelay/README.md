# PulseRelay — Real-Time Peer-to-Peer Video Matchmaking

> Low-latency 1:1 random video calling powered by **WebRTC**, **Socket.IO**, **React**, **Node.js**, **Express**, and **MongoDB** — engineered with smart interest-based matchmaking, live connection telemetry, ephemeral chat, and production safety controls.

[![CI/CD](https://github.com/YOUR_USERNAME/pulserelay/actions/workflows/ci.yml/badge.svg)](https://github.com/YOUR_USERNAME/pulserelay/actions)
![Node](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![WebRTC](https://img.shields.io/badge/WebRTC-P2P-FF6F00)

**[Live Demo](https://pulserelay.vercel.app)** • **[API Health](https://pulserelay-api.onrender.com/api/health)** • **[Architecture](#-system-architecture)**

---

## Key Features

- **Smart Interest-Based Matchmaking with Fallback** — Scores queued peers by overlapping topic tags (`tech`, `career`, `music`, etc.) and automatically widens to general matching after a configurable wait window (`15s` default) to prevent queue starvation.
- **Deterministic WebRTC Signaling & ICE Restart** — Eliminates SDP offer glare by assigning a single initiator server-side, queues early ICE candidates until `remoteDescription` is set, and triggers automatic `iceRestart` on transient network failures.
- **Live Connection Telemetry HUD** — Polls `RTCPeerConnection.getStats()` every `2.5s` to display real-time RTT latency, packet loss %, and active route type (direct P2P vs. TURN relay).
- **In-Call Moderation & Safety** — Enforces skip cooldowns (`60s` default) to avoid immediate re-matching, persists abuse reports in MongoDB, auto-blocks reported peers, and auto-suspends accounts crossing the report threshold.
- **Mid-Call Device Hot-Swapping** — Switches cameras and microphones seamlessly via `RTCRtpSender.replaceTrack()` without dropping the peer connection.
- **Ephemeral Room Chat & Reactions** — Low-latency Socket.IO room messaging with typing indicators, Zod validation, and automatic memory wipe when a call ends.
- **Zero-Friction Guest + JWT Auth** — Instant demo entry via Guest Session tokens, plus full email/password signup (`bcryptjs` + JWT) for persistent stats and call history.

---

## System Architecture

```
React 18 + Vite Client  <-- HTTPS / REST -->  Express API (Auth, ICE, History, Reports)
        |                                                |
        +------- WSS (Socket.IO + JWT Auth) -------------+--> Matchmaker & SessionStore
        |                                                |
        +======= Encrypted WebRTC Media (P2P) ===========+    MongoDB (Users, CallSessions, Reports)
                      STUN / Optional TURN
```

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, Tailwind CSS, Socket.IO Client, Lucide Icons, WebRTC API |
| **Backend** | Node.js 18+ (ESM), Express, Socket.IO, Zod, Helmet, bcryptjs, JWT |
| **Database** | MongoDB 7 (Mongoose ODM) |
| **DevOps & CI** | Docker (multi-stage, non-root), Docker Compose, Nginx, GitHub Actions |
| **Testing** | Node.js built-in test runner (`node --test`) |

---

## Local Setup

### Option 1: Docker Compose (Fastest)

```bash
cp .env.example .env
docker compose up --build
```

- Frontend: `http://localhost:8080`
- Backend API: `http://localhost:5000/api/health`

### Option 2: Manual Development

**1. Start Backend**

```bash
cd server
cp .env.example .env
npm install
npm test
npm run dev
```

**2. Start Frontend**

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173` in two browser tabs (or incognito + regular) to test a live P2P call.

---

## REST API Reference

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server, DB, active room & queue health |
| `GET` | `/api/auth/interests` | Public | Allowed matchmaking interest tags |
| `POST` | `/api/auth/guest` | Public | Create zero-friction guest session + JWT |
| `POST` | `/api/auth/register` | Public | Register account with bcrypt + JWT |
| `POST` | `/api/auth/login` | Public | Sign in and receive JWT |
| `GET` | `/api/auth/me` | Bearer JWT | Fetch current user profile & call stats |
| `PATCH` | `/api/auth/me/interests` | Bearer JWT | Update saved interest tags |
| `GET` | `/api/ice-servers` | Bearer JWT | Retrieve STUN/TURN ICE server config |
| `GET` | `/api/sessions/history` | Bearer JWT | List past call sessions with telemetry |
| `POST` | `/api/reports` | Bearer JWT | Report & auto-block a peer from a call |

---

## Screenshots

> Add real screenshots after deployment:
> - `docs/screenshots/landing.png` — Guest onboarding & interest picker
> - `docs/screenshots/call-room.png` — Live P2P call with telemetry HUD & ephemeral chat
> - `docs/screenshots/history.png` — Call session history & latency analytics

---

## License

MIT
