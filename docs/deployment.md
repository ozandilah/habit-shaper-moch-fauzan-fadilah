# Deployment (public demo)

How to run Habit Shaper on a VPS that already hosts other sites, under its own subdomain
(for example `habit.example.com`), without touching those sites.

## Shape

```
Internet ──443──▶ host reverse proxy (nginx / Caddy, TLS)
                     │  server_name habit.example.com
                     ▼
               127.0.0.1:8081 ──▶ web (nginx: SPA + /api proxy) ──▶ api ──▶ db
```

- `compose.prod.yml` publishes the `web` container on **127.0.0.1 only**, so the app is
  reachable only through the host proxy. MySQL is never published.
- The stack runs in its own compose project with its own network and volume (`db-data`),
  so other containers and sites on the host are unaffected.
- Secrets (`JWT_SECRET`, MySQL passwords) have no defaults in production: compose refuses to
  start until they are set in `.env`. `COOKIE_SECURE` defaults to `true`.

## Steps

1. **DNS**: add an `A` record `habit` → the VPS public IP. Wait until
   `dig +short habit.example.com` returns that IP.
2. **Code**: on the VPS (Docker with the compose plugin installed):

   ```bash
   git clone <repo-url> habit-shaper && cd habit-shaper
   ```

3. **Secrets**: create `.env` (never commit it):

   ```bash
   cat > .env <<EOF
   MYSQL_ROOT_PASSWORD=$(openssl rand -hex 24)
   MYSQL_PASSWORD=$(openssl rand -hex 24)
   JWT_SECRET=$(openssl rand -hex 48)
   WEB_PORT=8081
   EOF
   chmod 600 .env
   ```

   `SEED_DEMO` stays `true` so reviewers can sign in with `demo@example.com` / `password123`.
   Pick another `WEB_PORT` if 8081 is taken on the host.

4. **Start**:

   ```bash
   docker compose -f compose.yml -f compose.prod.yml up -d --build
   curl -fsS http://127.0.0.1:8081/api/health   # → {"status":"ok"}
   ```

5. **Reverse proxy + TLS** (host nginx example):

   ```nginx
   # /etc/nginx/sites-available/habit.example.com
   server {
     listen 80;
     server_name habit.example.com;
     location / {
       proxy_pass http://127.0.0.1:8081;
       proxy_set_header Host $host;
       proxy_set_header X-Real-IP $remote_addr;
       proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
       proxy_set_header X-Forwarded-Proto $scheme;
     }
   }
   ```

   ```bash
   sudo ln -s /etc/nginx/sites-available/habit.example.com /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   sudo certbot --nginx -d habit.example.com   # adds the 443 block and the HTTP→HTTPS redirect
   ```

   With Caddy the whole block is `habit.example.com { reverse_proxy 127.0.0.1:8081 }`
   (TLS is automatic).

## Updating

```bash
git pull
docker compose -f compose.yml -f compose.prod.yml up -d --build
```

Migrations run on api start; data in the `db-data` volume is kept.

## Backup

```bash
docker compose exec db sh -c 'mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" habit_shaper' > backup-$(date +%F).sql
```

Never run `docker compose down -v` in production: `-v` deletes the database volume.
