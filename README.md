# Kabaza 🚕

A full-stack ride-hailing mobile app built for Malawi. Riders book rides in real time, drivers accept and complete trips, and both sides stay synced via WebSockets.

## Tech Stack

- **Mobile:** React Native, Redux Toolkit, Socket.IO client, React Navigation
- **Backend:** FastAPI (Python), SQLAlchemy, PostgreSQL
- **Real-time:** Socket.IO
- **Auth:** JWT + OTP (phone-based)
- **Maps:** Google Maps / Places API

## Features

- Phone-number OTP login with JWT session
- Rider: location search, fare estimate, ride booking
- Driver: go online/offline, view ride requests, accept/start/complete
- Real-time ride status updates via Socket.IO
- Ride history, favorites, and driver earnings breakdown
- Offline-aware UI states

## Architecture

[React Native App]
│ REST (Axios) ───────► [FastAPI]
│ WebSocket (Socket.IO) ─► [Socket.IO server]
│
▼
[PostgreSQL]