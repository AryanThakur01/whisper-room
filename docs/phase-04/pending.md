# Whisper Room: Pending Items

*Phase 4: Architecture · 10 December 2026*

Open items from phase 4. None of them blocks building: development runs locally, and these are settled before launch.

| Item | Status | Settled when |
| :--- | :--- | :--- |
| **Relay hosting** | Decided: AWS Lightsail, Mumbai, 1 GB plan ($7/month), defined in Terraform and set up by Ansible; the web app is served from the same instance by Caddy. See [technical design §14](technical-design.md#14-deployment) | Done |
| **Relay domain** | Decided: `whisper.aryanthakur.dev` (web app) and `relay.whisper.aryanthakur.dev` (relay), in the existing Route 53 zone. `configs.ts` updated | Done |
| **Production database** | Decided: Supabase (free), Postgres 17, Mumbai, through the session pooler. Created by hand; migrations run on every deploy | Done |
| **Postgres timeouts** | Not in the technical design yet: `idle_in_transaction_session_timeout` 10 s, `lock_timeout` 3 s, `statement_timeout` 5 s; no network waits inside a transaction | When writing the database code (B37) |
| **README** | Done: rewritten for the finished MVP (what it does, how it works, setup, commands, configuration, security) | Done (B33) |
