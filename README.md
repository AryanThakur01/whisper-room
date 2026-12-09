# 🔐 Whisper Room

> An end to end encrypted chat app built from scratch on the Signal Protocol (X3DH + Double Ratchet), with a live "glass box" panel that shows every key, every encryption step, and exactly what the server can and cannot see.

[![CI](https://github.com/AryanThakur01/whisper-room/actions/workflows/ci.yml/badge.svg)](https://github.com/AryanThakur01/whisper-room/actions/workflows/ci.yml)
[![License](https://img.shields.io/github/license/AryanThakur01/whisper-room)](LICENSE)

> ⚠️ Educational, not audited. Do not use for real secrets.

---

## 📖 Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [License](#license)

---

## Overview

Every app says "messages are end to end encrypted" and moves on. Whisper Room makes it visible: chat on the left, live crypto internals on the right, plus an attack mode that demonstrates forward secrecy and self healing. See [docs/ideation.md](docs/ideation.md) for the full plan.

---

## Tech Stack

| Layer       | Technology |
|-------------|------------|
| Language    | TypeScript |
| Frontend    | Vite, React, TanStack Router, Tailwind CSS |
| Crypto      | libsodium.js (primitives), protocol written by hand |
| Relay       | Node.js + WebSocket |
| CI/CD       | GitHub Actions |

---

## Project Structure

```
whisper-room/
  .githooks/   commit message lint
  .github/     CI, issue and PR templates
  docs/        ideation, protocol notes, diagrams
  scripts/     setup.sh, run.sh
  web/         React app (chat UI + glass box panel)
```

---

## Getting Started

### Prerequisites

```bash
node >= 22
pnpm >= 10
```

### Installation

```bash
# 1. Clone the repo
git clone git@github.com:AryanThakur01/whisper-room.git
cd whisper-room

# 2. Setup the project (githooks, pnpm install, etc.)
./scripts/setup.sh

# 3. Run the dev server
./scripts/run.sh
```

---

## License

This project is licensed under the [MIT License](LICENSE).
