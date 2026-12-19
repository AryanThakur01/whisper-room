# Whisper Room: Deployment & Rollback Runbook

*Phase 7: Launch · 19 December 2026*

How Whisper Room runs in production, how a release ships, and how to undo one.

| | |
| :--- | :--- |
| Web app | https://whisper.aryanthakur.dev |
| Relay | https://relay.whisper.aryanthakur.dev (`/healthz` checks the database too) |
| Server | AWS Lightsail `whisper-room-relay`, Mumbai, Ubuntu 24.04, 1 GB |
| Database | Supabase, Mumbai, session pooler |
| Infrastructure code | [`AryanThakur01/infrastructure`](https://github.com/AryanThakur01/infrastructure), folder `whisper-room/` |

---

## 1. How it fits together

```
browser ──HTTPS──► Caddy ─┬─ whisper.aryanthakur.dev        ──► /opt/whisper-room/current/web  (static files)
                          └─ relay.whisper.aryanthakur.dev  ──► 127.0.0.1:8080  (Node relay) ──► Supabase
```

| Layer | Tool | What it owns |
| :--- | :--- | :--- |
| Cloud resources | Terraform | Instance, static IP, Lightsail firewall, DNS records, budget alert, the GitHub deploy role |
| Server setup | Ansible `site.yml` | Updates, swap, `ufw`, Node, Caddy and its Caddyfile, the relay's settings and `systemd` service |
| Releases | Ansible `deploy.yml`, run by GitHub Actions | Unpacking a release, migrations, switching, restarting, health checks |

**On the server**

| Path | What |
| :--- | :--- |
| `/opt/whisper-room/releases/<run>-<sha>/` | One folder per release: `relay/` (built code, migrations, production dependencies) and `web/` |
| `/opt/whisper-room/current` | Link to the live release |
| `/etc/whisper-room/relay.env` | The relay's settings, including `DATABASE_URL`; root and the relay only |
| `/etc/caddy/Caddyfile` | Written by Ansible |
| `/etc/caddy/whisper-headers.caddy` | The web app's security headers, generated from `security-headers.ts` on every deploy |

---

## 2. Shipping a release

Every push to `prod` deploys, merges included. Usually:

```sh
git checkout prod && git merge main && git push
```

The **Deploy** workflow then:

1. Runs the same checks as CI: typecheck, tests, build.
2. Builds for production (`ENV=production`) and packages `relay.tar.gz`, `web.tar.gz` and `headers.caddy`.
3. Gets short-lived AWS credentials through GitHub OIDC, then a short-lived SSH login for the instance.
4. Runs `deploy.yml`: unpacks the release, **runs migrations**, installs the headers, switches `current`, restarts the relay, reloads Caddy.
5. Waits for `/healthz` on the server, then checks both sites over HTTPS from outside. Any failure fails the run.
6. Keeps the newest three releases.

A deploy closes every socket for a second or two; open tabs reconnect and resume.

---

## 3. Rolling back

Releases stay on the server three deep. To go back one:

```sh
./run.sh prod ssh
ls -1t /opt/whisper-room/releases          # newest first; the second line is the previous release
sudo ln -sfn /opt/whisper-room/releases/<previous> /opt/whisper-room/current
sudo systemctl restart whisper-relay
curl -s http://127.0.0.1:8080/healthz      # {"status":"ok"}
```

Then fix forward on `main` and merge into `prod` again; the next deploy replaces the rollback.

**Migrations only go forward.** If the bad release added a migration, the older code runs against the newer schema. Adding columns or tables is safe for older code; for anything else, ship a migration that undoes it instead of rolling back.

---

## 4. Everyday commands

From `infrastructure/whisper-room/`:

| Command | What it does |
| :--- | :--- |
| `./run.sh prod ssh` | Log in with Lightsail's short-lived key |
| `./run.sh prod ansible site.yml --check --diff` | Show what server setup would change |
| `./run.sh prod ansible site.yml` | Apply server setup (safe to repeat) |
| `./run.sh prod tfplan` / `tfapply` | Plan or apply cloud changes |

On the server:

| Command | What it does |
| :--- | :--- |
| `journalctl -u whisper-relay -f` | Follow the relay's log |
| `systemctl status whisper-relay` | Is the relay running |
| `journalctl -u caddy -f` | Follow Caddy (certificates, proxy errors) |
| `readlink /opt/whisper-room/current` | Which release is live |

---

## 5. Changing settings

| To change | Do |
| :--- | :--- |
| `DATABASE_URL` | Edit `ansible/vars/prod.yml`, run `./run.sh prod ansible site.yml`; the relay restarts |
| Caddy, Node, `ufw`, the service | Edit the role, run `site.yml` |
| Security headers | Edit `app/apps/web/src/configs/security-headers.ts`; the next deploy applies them |
| App or relay addresses | `configs.ts` (web), `group_vars/all.yml` (Ansible) and `variables.tf` (Terraform) together |

---

## 6. When something breaks

| Symptom | Check |
| :--- | :--- |
| Deploy fails at "Wait for the relay" | `journalctl -u whisper-relay -n 50`; usually `DATABASE_URL`, or Supabase paused |
| `/healthz` says `unavailable` | Supabase dashboard: a paused project needs restoring |
| Certificate errors | `journalctl -u caddy`; DNS for both names must point at the static IP, and ports 80 and 443 must be open |
| Deploy fails at "Configure AWS credentials" | The push wasn't to `prod`, or `ROLE_ARN` in `deploy.yml` doesn't match Terraform's `github_deploy_role_arn` |
| Server unreachable | Lightsail console: instance state and metrics; reboot from there if needed |
