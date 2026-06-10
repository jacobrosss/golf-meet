# Golf North Backend

Express + Prisma + SQLite backend for geocoding and caching golf course locations.

## Setup

1. Install dependencies:
```bash
cd backend
npm install
```

2. Initialize database:
```bash
npx prisma migrate dev --name init
```

3. Seed courses (adds them without coordinates):
```bash
npm run db:seed
```

4. Geocode all courses (one-time setup):
```bash
# Start server first
npm run dev

# Then in another terminal, geocode all:
curl -X POST http://localhost:3001/api/admin/geocode-all
```

5. Server runs on `http://localhost:3001`

## API Endpoints

- `GET /api/courses` - All courses
- `GET /api/courses/geocoded` - Only courses with coordinates
- `GET /api/courses/:id` - Single course
- `POST /api/courses/:id/geocode` - Geocode single course
- `POST /api/admin/geocode-all` - Geocode all ungeocoded courses

## Development

```bash
npm run dev    # Start with nodemon
```
