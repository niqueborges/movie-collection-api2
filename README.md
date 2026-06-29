# Movie Collection API

**Membros:** Monique Borges, Lucas Mateus, Vitor Alexandre

REST API for managing movies, personal watchlists, and user reviews.

- **Stack**: NestJS + TypeScript + PostgreSQL + TypeORM + JWT
- **Deadline**: 06/29/2026 by 5:30 PM
- **Full Requirements**: [docs/requirements.md](./docs/requirements.md)

---

## Summary

- [Requirements](#requirements)
- [Installation](#installation)
- [Configuration](#configuration)
- [Running the project](#running-the-project)
- [Implemented endpoints](#implemented-endpoints)
- [Project structure](#project-structure)

---

## Requirements

- Node.js v18 or higher
- npm v8 or higher
- Docker Desktop

---

## Installation

```bash
git clone https://github.com/niqueborges/movie-collection-api2.git
cd movie-collection-api2
npm install
```

---

## Configuration

Create the `.env` file from the example:

```bash
cp .env.example .env
```

Fill in the values in `.env`:

```env
PORT=3000

DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=movie_api
DATABASE_USER=postgres
DATABASE_PASSWORD=your_password_here

JWT_SECRET=a_long_and_random_string
JWT_EXPIRATION=1d
```

---

## Running the project

### 1. Start the database

```bash
docker compose up -d
```

Verify if it's up:

```bash
docker ps
```

The container `movie_api_db` should appear with the status `Up`.

### 2. Start the API

```bash
# Development (watch mode)
npm run start:dev

# Production
npm run build
npm run start:prod
```

The API will be available at `http://localhost:3000/api`.

### 3. Run tests

```bash
npm run test          # unit tests
npm run test:cov      # with coverage
```

### 4. Documentation (Swagger)

The API has auto-generated interactive documentation.
After starting the project locally, access:
**[http://localhost:3000/api/docs](http://localhost:3000/api/docs)**

> To test in Postman/Insomnia, you can import the `docs/swagger.json` file which already contains the mapped routes and DTOs.

---

## Implemented endpoints

> Base URL: `http://localhost:3000/api`
>
> Protected endpoints require the header: `Authorization: Bearer <token>`

### Authentication

| Method | Route              | Protected | Description        |
| ------ | ------------------ | --------- | ------------------ |
| POST   | `/auth/register` | No        | User registration  |
| POST   | `/auth/login`    | No        | Login, returns JWT |

#### POST /auth/register

```json
// Body
{
  "name": "Ana Silva",
  "email": "ana@email.com",
  "password": "123456"
}

// Response 201
{
  "user": {
    "id": "uuid",
    "name": "Ana Silva",
    "email": "ana@email.com"
  },
  "access_token": "eyJhbGci..."
}
```

#### POST /auth/login

```json
// Body
{
  "email": "ana@email.com",
  "password": "123456"
}

// Response 200
{
  "user": {
    "id": "uuid",
    "name": "Ana Silva",
    "email": "ana@email.com"
  },
  "access_token": "eyJhbGci..."
}
```

### Users

| Method | Route         | Protected | Description                |
| ------ | ------------- | --------- | -------------------------- |
| GET    | `/users/me` | JWT       | Authenticated user profile |
| PATCH  | `/users/me` | JWT       | Update profile name        |

#### GET /users/me

```json
// Response 200
{
  "id": "uuid",
  "name": "Ana Silva",
  "email": "ana@email.com",
  "createdAt": "2026-06-23T15:14:03.473Z",
  "updatedAt": "2026-06-23T15:14:03.473Z"
}
```

#### PATCH /users/me

```json
// Body
{
  "name": "Ana Souza"
}

// Response 200
{
  "id": "uuid",
  "name": "Ana Souza",
  "email": "ana@email.com",
  "createdAt": "2026-06-23T15:14:03.473Z",
  "updatedAt": "2026-06-23T15:30:00.000Z"
}
```

### Movies

| Method | Route              | Protected | Description                             |
| ------ | ------------------ | --------- | --------------------------------------- |
| POST   | `/movies`        | JWT       | Register movie                          |
| GET    | `/movies`        | No        | List movies with pagination and filters |
| GET    | `/movies/:id`    | No        | Movie details                           |
| PUT    | `/movies/:id`    | JWT       | Update movie information                |
| DELETE | `/movies/:id`    | JWT       | Delete a movie                          |
| POST   | `/movies/import` | JWT       | Import movies from CSV or JSON file     |

### Watchlist

| Method | Route                   | Protected | Description                  |
| ------ | ----------------------- | --------- | ---------------------------- |
| POST   | `/watchlist`          | JWT       | Add movie to watchlist       |
| GET    | `/watchlist`          | JWT       | List movies in the watchlist |
| DELETE | `/watchlist/:movieId` | JWT       | Remove movie from watchlist  |

### Reviews

| Method | Route            | Protected | Description                     |
| ------ | ---------------- | --------- | ------------------------------- |
| POST   | `/reviews`     | JWT       | Rate a movie                    |
| GET    | `/reviews/me`  | JWT       | List authenticated user reviews |
| PATCH  | `/reviews/:id` | JWT       | Update a review rating          |
| DELETE | `/reviews/:id` | JWT       | Delete a review                 |

## Project structure

```
src/
  auth/
    dto/              # LoginDto, RegisterDto
    guards/           # JwtAuthGuard
    strategies/       # JwtStrategy
    auth.controller.ts
    auth.module.ts
    auth.service.ts
  users/
    dto/              # CreateUserDto, UpdateUserDto
    entities/         # User
    users.controller.ts
    users.module.ts
    users.service.ts
  movies/
    dto/
    entities/
    movies.controller.ts
    movies.module.ts
    movies.service.ts
  watchlist/        
    dto/
    entities/
    watchlist.controller.ts
    watchlist.module.ts
    watchlist.service.ts
  reviews/          
    dto/
    entities/
    reviews.controller.ts
    reviews.module.ts
    reviews.service.ts
  app.module.ts
  main.ts
docs/
  guide-movies.md
  guide-reviews.md
  guide-watchlist.md
  requirements.md     # original bootcamp requirements
  swagger.json        # documentation export for easy importing
docker-compose.yml
.env.example
```

---

## Environment variables

| Variable              | Description       | Example                 |
| --------------------- | ----------------- | ----------------------- |
| `PORT`              | API Port          | `3000`                |
| `DATABASE_HOST`     | Database host     | `localhost`           |
| `DATABASE_PORT`     | Database port     | `5432`                |
| `DATABASE_NAME`     | Database name     | `movie_api`           |
| `DATABASE_USER`     | Database user     | `postgres`            |
| `DATABASE_PASSWORD` | Database password | `your_password`       |
| `JWT_SECRET`        | JWT secret key    | long and random string  |
| `JWT_EXPIRATION`    | Token expiration  | `1d`, `7d`, `12h` |
