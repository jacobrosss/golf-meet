# Docker Deployment Guide

## Quick Start

Build and run locally with Docker Compose:

```bash
docker-compose up --build
```

Access the app at `http://localhost`

## Unraid Deployment

### Option 1: Docker Compose (Recommended)

1. Install the **Compose.Manager** plugin from Community Applications
2. Create a new stack folder (e.g., `golf-north`)
3. Copy `docker-compose.yml` and the `backend/` folder to the stack
4. Add to **Extra Parameters** in Compose.Manager: `--build`
5. Start the stack

### Option 2: Individual Containers

**Backend Container:**
- Repository: Point to your backend Dockerfile
- Container Port: `3001` → Host Port: `3001`
- Add Volume: `/mnt/user/appdata/golf-north/data` → `/app/data`
- Environment Variable: `DATABASE_URL=file:/app/data/golf.db`

**Frontend Container:**
- Repository: Point to your frontend Dockerfile
- Container Port: `80` → Host Port: `80` (or custom)
- No volumes needed

### Option 3: GitHub + Docker Hub (Automated)

Push to GitHub and set up automated builds on Docker Hub:
1. Create two repos: `golf-north-frontend` and `golf-north-backend`
2. Link to GitHub for automated builds
3. On Unraid, use the Community Applications "Add Container" with these images

## Environment Variables

### Backend
| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3001` | Server port |
| `DATABASE_URL` | `file:/app/data/golf.db` | SQLite database path |
| `NODE_ENV` | `development` | Set to `production` for deployment |

### Frontend
No environment variables needed - API URL is auto-detected.

## Data Persistence

The SQLite database is stored in a Docker volume `golf-data` (or mapped host path on Unraid). This persists:
- Golf course data
- Geocoded coordinates

## Updating

To update after code changes:

```bash
docker-compose down
docker-compose up --build
```

On Unraid with Compose.Manager: Click **Update Stack**

## Troubleshooting

**Database not seeded:**
Check container logs: `docker logs golf-backend`
The startup script auto-seeds if database is empty.

**CORS errors:**
Ensure `NODE_ENV=production` is set for production builds.

**Frontend can't connect to API:**
In Docker, nginx proxies `/api` to the backend. Check that both containers are on the same network.
