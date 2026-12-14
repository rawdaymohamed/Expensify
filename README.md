# 💸 Expensify - Simple Money Tracker

> A mobile-first, full-stack personal finance tracker designed to help you monitor your income, expenses, and overall balance effortlessly.

## ✨ Features

- **Secure Authentication:** User registration and login with JWT sessions. Expired sessions and unauthorized API responses sign you out and redirect you to login.
- **Transaction Management:** Full CRUD (Create, Read, Update, Delete) capabilities for your daily transactions.
- **Smart Dashboard:** A refreshed overview of income, expenses, and balance, with a shared date range for summaries, charts, and transactions. Choose This month, Last month, Last 30 days, or All-time.
- **Spending Insights:** View expenses by category and explore daily spending with a chart that supports hover, touch, and keyboard navigation, plus a daily totals table. Days without expenses show $0.
- **Search and Filters:** Search transactions by category or note, filter by income or expense, and browse paginated results.
- **Mobile-First Design:** A highly responsive, clean, and modern UI optimized for smaller screens.
- **Appearance Preferences:** Choose Light, Dark, or System from any page. The browser remembers your choice, and shared colors keep forms, charts, menus, dialogs, and notifications consistent.

## Latest Updates — December 14, 2026

- [`090b809`](https://github.com/rawdaymohamed/Expensify/commit/090b809a63de22b8e1f8db48ae8c876d90d10887) — Added Light, Dark, and System appearance options, persistent theme preferences, and theme tests.
- [`66b990a`](https://github.com/rawdaymohamed/Expensify/commit/66b990a27d1c11f85d71d4c1bb96974650688db7) — Fixed Vercel API startup by awaiting MongoDB before handling API requests. Concurrent requests share a connection attempt; connection failures return a retryable 503 response.
- [`50cd298`](https://github.com/rawdaymohamed/Expensify/commit/50cd29832f3bcd4f3c49b42f60249cf047f1febc) — Refreshed the dashboard layout, introduced a shared date range, and added dashboard UI tests.
- [`e4ab55c`](https://github.com/rawdaymohamed/Expensify/commit/e4ab55cad6ae502d00b8c5ce751858392e704af6) — Added the daily spending chart and API endpoint, and migrated frontend and backend tests to Vitest.
- [`c15e341`](https://github.com/rawdaymohamed/Expensify/commit/c15e341a784fb22acccdb055f8dec08ac3972c3e) — Fixed JWT expiration handling, including clearing stored sessions and cached API data when signing out.

## 🛠️ Tech Stack

- **Frontend:** React, Vite, React Router, Redux Toolkit / RTK Query, Tailwind CSS, shadcn/ui, next-themes
- **Backend:** Node.js, Express.js
- **Database:** MongoDB (with Mongoose aggregation pipelines)
- **Testing:** Vitest, React Testing Library, jsdom, Supertest
- **Development Environment:** Ubuntu, VSCode

## Demo

https://itsexpensify.vercel.app/

## Screenshots

### Latest UI

The latest screenshots are available in [`docs/v2`](./docs/v2/).

#### Light Mode

![Light-mode dashboard with spending insights](./docs/v2/homepage-light.png)

#### Dark Mode

| Dashboard |
| --------- |

Add Transaction
![Dark-mode dashboard with spending insights](./docs/v2/homepage-dark.png) |
![Add transaction in dark mode](./docs/v2/add-transaction-dark.png)
| Login | Register |
| --- | --- |
| ![Login in dark mode](./docs/v2/login-dark.png) | ![Registration in dark mode](./docs/v2/register-dark.png) |

<details>
<summary>Earlier UI screenshots</summary>

<p align="center">
<img src="./docs/login_v2.png" alt="Login">
<br/>
<img src="./docs/register_v2.png" alt="Register">
<br/>
<img src="./docs/add-transaction_v2.png" alt="Add Transaction Mobile">
<br/>
<img src="./docs/update_transaction.png" alt="Dashboard">
<br/>
<img src="./docs/dashboard_empty1.png" alt="Dashboard Empty 1">
<br/>
<img src="./docs/dashboard_empty2.png" alt="Dashboard Empty">
<br/>
<img src="./docs/dashboard_v2.png" alt="Dashboard">
<br/><img src="./docs/dashboard2_v2.png" alt="Dashboard">
</p>

</details>

## 🚀 Getting Started

To get a local copy up and running, follow these simple steps.

### Prerequisites

- Node.js installed
- A MongoDB URI (local or Atlas)

### Installation

1. Clone the repo

   ```sh
   git clone https://github.com/rawdaymohamed/Expensify.git
   ```

2. Navigate to the project directory
   ```sh
   cd Expensify
   ```
3. Install dependencies for both client and server
   ```sh
   npm --prefix server install
   npm --prefix client install
   ```
4. Copy the environment examples from the project root:

   ```sh
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```

   Update `server/.env` with your MongoDB connection and JWT secret:

   ```env
   PORT=5000
   CLIENT_URL=http://localhost:5173
   MONGODB_URI=mongodb://localhost:27017/expensify
   JWT_SECRET=replace_with_a_random_secret
   JWT_EXPIRES_IN=7d
   ```

   Set the API URL in `client/.env`:

   ```env
   VITE_API_URL=http://localhost:5000/api
   ```

5. Start the backend from the project root:

   ```sh
   npm --prefix server run dev
   ```

   In a second terminal, start the frontend from the project root:

   ```sh
   npm --prefix client run dev
   ```

6. Open your browser and navigate to `http://localhost:5173` to see the app in action!

## Testing

Run both test suites from the project root:

```sh
npm --prefix client test
npm --prefix server test
```

Use `npm --prefix client run test:watch` or `npm --prefix server run test:watch` during development.

- The frontend uses Vitest, jsdom, and React Testing Library for the dashboard, daily spending chart, theme selection, and protected routes, plus unit tests for sessions and API behavior.
- The backend uses Vitest and Supertest against the Express app, exercising routing, JWT authentication, validation, daily spending aggregation, and database connection handling. Database methods are mocked, so tests do not connect to MongoDB or start the normal server. Live database integration is not covered by these tests.
