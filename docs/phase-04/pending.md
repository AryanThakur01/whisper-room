# Whisper Room: Pending Items

*Phase 4: Architecture · 10 December 2026*

Open items from phase 4. None of them blocks building: development runs locally, and these are settled before launch.

| Item | Status | Settled when |
| :--- | :--- | :--- |
| **Relay hosting** | Undecided. Options: AWS EC2 or Lightsail in Mumbai (if credits come through), Oracle Cloud Always Free (Micro was out of capacity; Pay As You Go fixes that), or a ~$5/month VM. Setup is the same everywhere: Linux VM, `systemd`, Caddy | Before deploy (B32); then update [technical design §14](technical-design.md#14-deployment) |
| **Relay domain** | Not chosen. Caddy needs a domain or subdomain for HTTPS and `wss://`. The web app uses placeholder staging and production addresses in `app/apps/web/src/configs/configs.ts` | Before deploy (B32); then update `configs.ts` |
| **Production database** | Not created. Supabase free tier, Postgres 17, region nearest the relay (Mumbai, else Singapore). Local Postgres 17 in Docker for development | Before deploy (B32) |
| **Postgres timeouts** | Not in the technical design yet: `idle_in_transaction_session_timeout` 10 s, `lock_timeout` 3 s, `statement_timeout` 5 s; no network waits inside a transaction | When writing the database code (B37) |
| **README** | Done: rewritten for the finished MVP (what it does, how it works, setup, commands, configuration, security) | Done (B33) |
