# Library Management System

NestJS + Prisma + PostgreSQL backend for a library's book catalog. This
repository contains the data layer: the schema, the migration, a seed script,
and the NestJS service that connects to the database.

## Where things are

| File | Purpose |
|---|---|
| `api/prisma/schema.prisma` | `Role` enum, `User`, `Genre`, `Book` (with a `genreId` foreign key and `@relation`), and the optional `Review` model |
| `api/prisma/migrations/` | The SQL migration applied to the hosted PostgreSQL database |
| `api/prisma/seed.ts` | Inserts 4 genres and 16 books spread across them |
| `api/src/prisma/prisma.service.ts` | `PrismaService` extends `PrismaClient`, implements `OnModuleInit`, and calls `this.$connect()` |
| `api/src/prisma/prisma.module.ts` | Global module that exports `PrismaService` |
| `api/.env.example` | `DATABASE_URL` placeholder (no real credentials) |

## Step-by-Step Solution

### 1. Write the Prisma schema

The schema is in `api/prisma/schema.prisma`:

~~~prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  PATRON
  LIBRARIAN
}

model User {
  id       Int      @id @default(autoincrement())
  email    String   @unique
  password String
  role     Role     @default(PATRON)
  reviews  Review[]
}

model Genre {
  id    Int    @id @default(autoincrement())
  name  String @unique
  slug  String @unique
  books Book[]
}

model Book {
  id              Int      @id @default(autoincrement())
  title           String
  author          String
  isbn            String   @unique
  description     String
  coverImage      String?
  totalCopies     Int      @default(1)
  availableCopies Int      @default(1)
  genreId         Int
  genre           Genre    @relation(fields: [genreId], references: [id])
  createdAt       DateTime @default(now())
  reviews         Review[]
}

model Review {
  id        Int      @id @default(autoincrement())
  rating    Int
  comment   String?
  bookId    Int
  userId    Int
  book      Book     @relation(fields: [bookId], references: [id])
  user      User     @relation(fields: [userId], references: [id])
  createdAt DateTime @default(now())

  @@unique([bookId, userId])
}
~~~

### 2. Run the migration

~~~bash
cd api
cp .env.example .env     # then put your real DATABASE_URL in .env
npm install
npx prisma migrate dev --name init
~~~

This creates the SQL in `api/prisma/migrations/` and applies it to the
hosted PostgreSQL database (Neon).

### 3. Build the PrismaService

`api/src/prisma/prisma.service.ts`:

~~~ts
import { Injectable, OnModuleInit } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  async onModuleInit() {
    await this.$connect();
  }
}
~~~

`PrismaModule` is registered in `app.module.ts`, so the connection opens
when the application starts.

### 4. Write the seed script

`api/prisma/seed.ts` inserts **4 genres** (Fantasy, Science Fiction, Mystery,
Biography) and **16 books**, four in each genre. Each book is linked to its
genre through `genreId`. The script clears old rows first, so it can be
re-run safely.

### 5. Run and verify the seed

~~~bash
npx prisma db seed
npx prisma studio    # confirm the books and genres appear
~~~

The seed prints `Seed complete: 4 genres, 16 books`.

### 6. Start the API

~~~bash
npm run start:dev
~~~

## Schema Decisions

### Why Book references Genre instead of embedding it

A `Book` stores a `genreId` foreign key rather than embedding the genre
name directly, because many books share one genre and genres are managed
independently (renaming a genre should not require updating every book).

- **No duplication:** "Science Fiction" is stored once, in the `Genre`
  table. Renaming it is a single update.
- **Consistency:** each book points to a real `Genre` row, so the database
  rejects genres that do not exist and prevents spelling variants such as
  "Sci-Fi" vs "Science Fiction".
- **Easy queries:** "all books in a genre" and "how many books per genre"
  are simple lookups on the `genreId` column.
- **Independent entities:** a genre can exist before it has any books
  (a one-to-many relationship).

### Other decisions

- `User.role` uses the `Role` enum (`PATRON`, `LIBRARIAN`), so PostgreSQL and
  TypeScript both reject any value other than those two.
- `User.email`, `Genre.name`, `Genre.slug`, and `Book.isbn` are unique to
  prevent duplicates.
- `Book` tracks `totalCopies` and `availableCopies` for lending later on.
- `Review` links a `Book` and a `User`; `@@unique([bookId, userId])` allows
  one review per user per book.
- `DATABASE_URL` lives in `.env` (git-ignored); `.env.example` shows the
  format with no real credentials.

### Modeling in Prisma vs. a document database

Modeling in Prisma felt different from how I would approach a document
database, where I could embed a book's genre (and later its reviews)
directly inside the book document and save it right away. In Prisma I could
not add a book until its `Genre` existed as its own table, because
`Book.genreId` has to point to a real row. Changing the schema also meant
writing a migration and applying it to the database, instead of just saving
a document with a different shape. In return, the generated Prisma Client
gave me typed methods for every model, so mistakes showed up as errors in
my editor rather than at runtime.

The part that stretched me most was the setup. Getting to a working data
layer took more steps than I expected: configuring Prisma, matching the
Prisma CLI and client versions, and fixing a mismatch where the CLI had moved
to a newer major version than the client. It was slower up front, but I now
understand how the pieces fit together, and the strict structure is what
makes the relationships and data integrity explicit.

## Book API, Auth & Authorization

### Environment variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret used to sign and verify login tokens |

Copy `api/.env.example` to `api/.env` and fill in real values. The real `.env` is git-ignored.

### Endpoints

| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Create a PATRON account (password hashed with bcrypt); returns the user and an `access_token` |
| POST | `/auth/login` | Public, limited to 5 per minute | Returns `{ "access_token": "..." }` |
| GET | `/users/profile` | Logged in | The authenticated user, read from `req.user` |
| GET | `/genres`, `/genres/:id` | Public | List or read genres |
| POST, PATCH, DELETE | `/genres`, `/genres/:id` | LIBRARIAN | Create, update, delete a genre |
| GET | `/books` | Public | List books with filters and pagination |
| GET | `/books/:id` | Public | Read one book |
| POST, PATCH, DELETE | `/books`, `/books/:id` | LIBRARIAN | Create, update, delete a book |

`GET /books` query parameters: `genreId` (filter), `search` (title or author, case-insensitive),
`page` (default 1) and `limit` (default 10, max 100). The response is
`{ "data": [...], "meta": { "total", "page", "limit", "totalPages" } }`.

### Auth and roles

- Send the token as `Authorization: Bearer <access_token>`.
- `JwtAuthGuard` checks the token (401 if missing or invalid).
- `RolesGuard` with `@Roles('LIBRARIAN')` checks `req.user.role` (403 if not allowed).
- Registration always creates a PATRON. The seed creates a demo librarian
  (`librarian@example.com` / `Librarian123!`) and a demo patron
  (`patron@example.com` / `Patron123!`). These are demo credentials for local development only.
- `ValidationPipe({ whitelist: true })` validates every request body and strips unknown fields.

### Postman

Import `docs/postman_collection.json` into Postman and run the requests from the top.

## Required files (direct links)

Each link opens the raw source of the file on the `main` branch.

| File | Link |
|---|---|
| `api/prisma/schema.prisma` | [view](https://raw.githubusercontent.com/Msfay254/library-management-system/main/api/prisma/schema.prisma) |
| `api/prisma/seed.ts` | [view](https://raw.githubusercontent.com/Msfay254/library-management-system/main/api/prisma/seed.ts) |
| `api/src/prisma/prisma.service.ts` | [view](https://raw.githubusercontent.com/Msfay254/library-management-system/main/api/src/prisma/prisma.service.ts) |
| `api/.env.example` | [view](https://raw.githubusercontent.com/Msfay254/library-management-system/main/api/.env.example) |
| `api/src/genres/genres.controller.ts` | [view](https://raw.githubusercontent.com/Msfay254/library-management-system/main/api/src/genres/genres.controller.ts) |
| `api/src/genres/genres.service.ts` | [view](https://raw.githubusercontent.com/Msfay254/library-management-system/main/api/src/genres/genres.service.ts) |
| `api/src/genres/genres.module.ts` | [view](https://raw.githubusercontent.com/Msfay254/library-management-system/main/api/src/genres/genres.module.ts) |
| `api/src/books/dto/create-book.dto.ts` | [view](https://raw.githubusercontent.com/Msfay254/library-management-system/main/api/src/books/dto/create-book.dto.ts) |
| `api/src/books/books.controller.ts` | [view](https://raw.githubusercontent.com/Msfay254/library-management-system/main/api/src/books/books.controller.ts) |
| `api/src/books/books.service.ts` | [view](https://raw.githubusercontent.com/Msfay254/library-management-system/main/api/src/books/books.service.ts) |
| `api/src/auth/auth.controller.ts` | [view](https://raw.githubusercontent.com/Msfay254/library-management-system/main/api/src/auth/auth.controller.ts) |
| `api/src/auth/auth.service.ts` | [view](https://raw.githubusercontent.com/Msfay254/library-management-system/main/api/src/auth/auth.service.ts) |
| `api/src/auth/auth.module.ts` | [view](https://raw.githubusercontent.com/Msfay254/library-management-system/main/api/src/auth/auth.module.ts) |
| `api/src/auth/jwt.strategy.ts` | [view](https://raw.githubusercontent.com/Msfay254/library-management-system/main/api/src/auth/jwt.strategy.ts) |
| `api/src/auth/jwt-auth.guard.ts` | [view](https://raw.githubusercontent.com/Msfay254/library-management-system/main/api/src/auth/jwt-auth.guard.ts) |
| `api/src/auth/roles.decorator.ts` | [view](https://raw.githubusercontent.com/Msfay254/library-management-system/main/api/src/auth/roles.decorator.ts) |
| `api/src/auth/roles.guard.ts` | [view](https://raw.githubusercontent.com/Msfay254/library-management-system/main/api/src/auth/roles.guard.ts) |
| `api/src/main.ts` | [view](https://raw.githubusercontent.com/Msfay254/library-management-system/main/api/src/main.ts) |
| `docs/postman_collection.json` | [view](https://raw.githubusercontent.com/Msfay254/library-management-system/main/docs/postman_collection.json) |


## Library Catalog (React client)

The patron-facing catalog lives in `client/` (React + Vite + React Router).

### Run it

1. Start the API: `cd api && npm run start:dev` (listens on port 3000).
2. In another terminal: `cd client && npm install && npm run dev`, then open http://localhost:5173.

`client/.env` sets `VITE_API_URL`, the address of the NestJS API (default `http://localhost:3000`).
It is a public address, so no secrets belong in it, because Vite copies `VITE_` variables into the browser code.

### Features

- Responsive grid of book cards (`BookGrid`, `BookCard`)
- Book detail page at `/books/:id`
- Genre filter, debounced live search by title or author, and a sort control (title or author)
- Skeleton loading cards, plus clear error (with a retry button) and empty states

### Files

| File | Purpose |
|---|---|
| `client/src/main.jsx` | Wraps `<App />` in `<BrowserRouter>` |
| `client/src/App.jsx` | Routes for `/` and `/books/:id` |
| `client/src/pages/HomePage.jsx` | Holds the filter state; renders `SearchBar`, `GenreFilter` (defined in the same file, filled from `GET /genres`), and `BookGrid` |
| `client/src/pages/BookDetail.jsx` | Reads the id with `useParams()` and fetches `GET /books/:id` |
| `client/src/components/BookGrid.jsx` | Fetches `GET /books` with `genreId` and `search`; loading, error, and empty states |
| `client/src/components/BookCard.jsx` | One book; rendered with `key={book.id}` |
| `client/src/components/SearchBar.jsx` | Debounces input with `setTimeout` and cleanup |
| `client/.env` | `VITE_API_URL` |

## Reading list, auth flow and space booking (client)

| Feature | Where | How it works |
|---|---|---|
| Reading list | `client/src/context/ReadingListContext.jsx` | A reducer handles `ADD_BOOK`, `REMOVE_BOOK` and `CLEAR_LIST`; the list is saved to and restored from `localStorage` |
| Navbar | `client/src/components/Navbar.jsx` | Shows the reading list count, a panel to remove books or clear the list, and login or logout links |
| Login and register | `client/src/pages/LoginPage.jsx`, `RegisterPage.jsx` | Controlled forms that post to `/auth/login` and `/auth/register` and store the returned JWT under the `token` key in `localStorage` |
| Protected route | `client/src/components/ProtectedRoute.jsx` | Redirects to `/login` when no token is stored; `/book-space` uses it |
| Space booking form | `client/src/pages/SpaceBookingPage.jsx` | A controlled form with a space dropdown and date, start time and end time inputs; it validates the request but the booking service is not connected yet |

Stretch: a guest's reading list is saved as `readingList:guest`. On login it is merged into the account's own list (`readingList:<user id>`), and logging out switches back to the guest list.

## Borrow tracking, space booking and admin routes (API)

| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/borrow-requests` | Logged in | Request to borrow a book: `{ "bookId": 1 }`. One open request per patron and book. |
| GET | `/borrow-requests/mine` | Logged in | The caller's own requests |
| GET | `/borrow-requests?status=PENDING` | LIBRARIAN | All requests, optionally filtered by status |
| PATCH | `/borrow-requests/:id` | LIBRARIAN | `{ "status": "APPROVED" \| "REJECTED" \| "RETURNED" }`. A late return sets `fineAmount`. |
| GET | `/bookings/spaces` | Public | The spaces that can be booked |
| POST | `/bookings` | Logged in | `{ "spaceId", "startTime", "endTime" }` (ISO date-times). Overlapping bookings get `409`. |
| GET | `/bookings/mine` | Logged in | The caller's own bookings |
| GET | `/bookings?spaceId=1` | LIBRARIAN | All bookings, optionally for one space |

**Borrow flow:** `PENDING` to `APPROVED` or `REJECTED`, and `APPROVED` to `RETURNED`. Approving starts a 14-day loan and takes one copy off the shelf. Returning puts it back and calculates the fine. A librarian may send an optional `dueDate` when approving, and `returnedAt` when returning, to record loans that started or ended on other dates.

**Fine rule:** `calculateFine(dueDate, returnDate, ratePerDay)` in `api/src/borrow-requests/fine-calculator.ts` returns 0 for an on-time return. For a late return it charges `ratePerDay` for every started day after the due date, rounded to cents. The rate comes from `FINE_RATE_PER_DAY` (default `0.50`).

**Booking conflicts:** before saving a booking, the service runs a Prisma `findFirst` for a confirmed booking of the same space that starts before the new one ends and ends after the new one starts. Back-to-back bookings are allowed.

**Tests:** `cd api && npm test` runs the unit tests in `fine-calculator.spec.ts`. They use `describe`, `it` and `expect`, which this project runs with Vitest.
