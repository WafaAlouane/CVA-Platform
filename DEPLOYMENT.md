# CVA Platform – Deployment to Ubuntu VPS (http://\<IP\>/cva)

End-to-end steps: from pushing to Git to a working **http://\<your-server-ip\>/cva** with an external PostgreSQL database (e.g. created and restored via pgAdmin).

---

## Part 1: GitHub and Docker Hub (one-time)

### 1.1 GitHub Actions secrets (Docker Hub)

1. Open your repo on GitHub → **Settings** → **Secrets and variables** → **Actions**.
2. **New repository secret**:
   - Name: `DOCKERHUB_USERNAME`  
   - Value: your Docker Hub username.
3. **New repository secret**:
   - Name: `DOCKERHUB_TOKEN`  
   - Value: a Docker Hub **Access Token** (not your password).
   - Create one at: https://hub.docker.com/settings/security → **New Access Token** (read/write).

### 1.2 Push code and build images

1. Commit and push your code (including `deploy/` and workflow changes):
   ```bash
   git add .
   git commit -m "Add deployment and /cva server setup"
   git push origin main
   ```

2. Trigger the CD workflow to build and push images to Docker Hub:
   - **Option A:** GitHub → **Actions** → **CD** → **Run workflow** (run on `main`).
   - **Option B:** Create a **Release** (tag, e.g. `v1.0.0`) and publish it; CD runs on release.

3. After the workflow succeeds, on Docker Hub you should see:
   - `YOUR_DOCKERHUB_USERNAME/cva-platform-backend:latest`
   - `YOUR_DOCKERHUB_USERNAME/cva-platform-frontend:latest`  
   (Frontend image is built for `/cva` so it works at `http://<IP>/cva`.)

---

## Part 2: Database (one-time, e.g. with pgAdmin)

1. Create a PostgreSQL database (on the same VPS or another server) with **PostGIS**:
   - DB name: `cva_platform` (or match `SPRING_DATASOURCE_URL`).
   - Create the database and enable PostGIS if needed:  
     `CREATE EXTENSION IF NOT EXISTS postgis;`

2. In pgAdmin (or any client), connect to that server and **import your SQL backup** into `cva_platform`.

3. Note for later:
   - **Host:** e.g. `your-db-server-ip` or `localhost` if DB is on the same VPS.
   - **Port:** usually `5432`.
   - **User / password** for the app.

---

## Part 3: Ubuntu VPS setup (one-time per server)

### 3.1 SSH into the server

```bash
ssh your_user@YOUR_SERVER_IP
```

### 3.2 Install Docker and Docker Compose

```bash
# Update and install prerequisites
sudo apt update && sudo apt install -y ca-certificates curl gnupg

# Add Docker’s official GPG key and repo
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# Install Docker Engine and Compose plugin
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# Optional: run without sudo
sudo usermod -aG docker $USER
# Then log out and back in (or new SSH session)
```

Check:

```bash
docker --version
docker compose version
```

---

## Part 4: Deploy CVA on the server (http://\<IP\>/cva)

### 4.1 Create app directory and files

On the VPS:

```bash
mkdir -p ~/cva-platform/deploy
cd ~/cva-platform/deploy
```

Create the two files below in `~/cva-platform/deploy/` (or copy from your repo).

**File: `gateway.conf`**

```nginx
upstream cva_frontend {
    server frontend:80;
}
upstream cva_backend {
    server backend:8082;
}

server {
    listen 80;
    server_name _;

    location /cva/ {
        proxy_pass http://cva_frontend/cva/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /api/ {
        proxy_pass http://cva_backend/api/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    location = /cva {
        return 301 /cva/;
    }
}
```

**File: `docker-compose.server.yml`**  
(You can copy this from the repo: `deploy/docker-compose.server.yml`. It uses `DOCKERHUB_USERNAME` from `.env` so you don’t edit the YAML.)

```yaml
services:
  gateway:
    image: nginx:alpine
    container_name: cva-gateway
    ports:
      - "80:80"
    volumes:
      - ./gateway.conf:/etc/nginx/conf.d/default.conf:ro
    depends_on:
      - frontend
      - backend
    restart: unless-stopped

  backend:
    image: ${DOCKERHUB_USERNAME}/cva-platform-backend:latest
    container_name: cva-backend
    environment:
      SPRING_PROFILES_ACTIVE: prod
      SPRING_DATASOURCE_URL: ${SPRING_DATASOURCE_URL}
      SPRING_DATASOURCE_USERNAME: ${SPRING_DATASOURCE_USERNAME}
      SPRING_DATASOURCE_PASSWORD: ${SPRING_DATASOURCE_PASSWORD}
      JWT_SECRET: ${JWT_SECRET}
      CORS_ALLOWED_ORIGINS: ${CORS_ALLOWED_ORIGINS:-http://localhost}
      FILE_UPLOAD_DIR: /app/uploads
    volumes:
      - backend_uploads:/app/uploads
    restart: unless-stopped

  frontend:
    image: ${DOCKERHUB_USERNAME}/cva-platform-frontend:latest
    container_name: cva-frontend
    restart: unless-stopped

volumes:
  backend_uploads:
```

Set `DOCKERHUB_USERNAME=yourdockerhubusername` in `.env` (see below).

### 4.2 Create `.env` on the server

In the same directory (`~/cva-platform/deploy/`):

```bash
nano .env
```

Add (adjust values to your DB and server):

```env
# Docker Hub username (must match the image names in docker-compose.server.yml)
DOCKERHUB_USERNAME=yourdockerhubusername

# Database (the one you created and imported backup into)
SPRING_DATASOURCE_URL=jdbc:postgresql://YOUR_DB_HOST:5432/cva_platform
SPRING_DATASOURCE_USERNAME=postgres
SPRING_DATASOURCE_PASSWORD=your_db_password

# Backend – generate with: openssl rand -base64 32
JWT_SECRET=your_long_random_jwt_secret

# Optional: if you use a domain or strict CORS later
# CORS_ALLOWED_ORIGINS=http://YOUR_SERVER_IP,https://yourdomain.com
```

- If the DB is on the **same VPS** (e.g. Postgres installed on the host): use the host’s IP from Docker’s perspective, e.g. `jdbc:postgresql://172.17.0.1:5432/cva_platform` (or add `extra_hosts: - "host.docker.internal:host-gateway"` to the backend service and use `host.docker.internal` in the URL). Ensure Postgres is listening on `0.0.0.0` or the Docker bridge IP so the container can connect.
- If the DB is **remote**: use that server’s IP or hostname. Ensure the VPS firewall allows outbound to port 5432 and the DB server allows inbound from the VPS IP.

Save and exit (Ctrl+O, Enter, Ctrl+X in nano).

### 4.3 (Optional) Copy from repo instead of typing

From your dev machine you can copy the deploy files to the server:

```bash
scp -r deploy/* your_user@YOUR_SERVER_IP:~/cva-platform/deploy/
```

Then on the server create only the `.env` file (step 4.2).

### 4.4 Start the stack

```bash
cd ~/cva-platform/deploy
docker compose -f docker-compose.server.yml up -d
```

### 4.5 Check that it’s running

```bash
docker compose -f docker-compose.server.yml ps
docker compose -f docker-compose.server.yml logs -f
```

Backend may take 30–60 seconds to start (DB connection, Flyway if used). If the backend fails, check logs:

```bash
docker compose -f docker-compose.server.yml logs backend
```

Fix DB URL, user, password, or firewall as needed.

### 4.6 Open the app

- In the browser: **http://\<YOUR_SERVER_IP\>/cva/**  
  (trailing slash is important; `/cva` redirects to `/cva/`.)
- API is at **http://\<YOUR_SERVER_IP\>/api/** (used by the frontend).

If port 80 is already in use (e.g. Traefik or another app), either:
- Change the gateway port in the compose (e.g. `"8080:80"`) and use **http://\<IP\>:8080/cva/**, or  
- Put Traefik in front and route a path (e.g. `/cva`) to this gateway container (same idea as above, path-based).

---

## Part 5: Using `application-prod.yml` on the server

The backend uses **production** config when `SPRING_PROFILES_ACTIVE=prod` is set. In `docker-compose.server.yml` we set:

```yaml
environment:
  SPRING_PROFILES_ACTIVE: prod
```

So the app **always** uses `application-prod.yml` (plus base `application.yml`) on the server. All DB, JWT, and CORS settings come from **environment variables** (your `.env`), not from hardcoded values in the repo.

---

## Quick reference

| Step | Where | Action |
|------|--------|--------|
| 1 | GitHub | Add `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` secrets |
| 2 | Local | Push code; run CD workflow (or create release) |
| 3 | DB | Create DB, enable PostGIS, import SQL backup (e.g. pgAdmin) |
| 4 | VPS | Install Docker + Docker Compose |
| 5 | VPS | Create `~/cva-platform/deploy/` with `gateway.conf`, `docker-compose.server.yml`, `.env` |
| 6 | VPS | `docker compose -f docker-compose.server.yml up -d` |
| 7 | Browser | Open **http://\<YOUR_SERVER_IP\>/cva/** |

If something doesn’t work, check: `.env` (DB URL, user, password, JWT_SECRET), firewall (80, 5432 if DB on host), and `docker compose logs backend` / `docker compose logs gateway`.
