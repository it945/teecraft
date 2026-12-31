# TeeCraft

Custom tee shirts, drawn by the customer. Next.js, TypeScript, Tailwind CSS, MySQL and Stripe Checkout, made to run on Hostinger.

## Run it on your computer

You need [Node.js](https://nodejs.org) 24 or newer.

```
npm install
npm run dev
```

Open http://localhost:3000. Without any settings the shop runs on sample data: you can design, order and send messages, and nothing is charged or delivered.

Customers need no account. Yours is at http://localhost:3000/admin: the first time, the page asks you to make it. Local orders and the local account are kept in the folder `.data`, which never goes to GitHub.

## Check it

```
npm run check
npm run test:e2e
```

The first line runs linting, types, tests and the build. The second walks through the shop in Chrome. GitHub runs both on every push, and also tests the database code on MySQL and MariaDB.

## Put it online

Follow [docs/hostinger.md](docs/hostinger.md). The settings it needs are listed in [.env.example](.env.example).

## What still needs the owner

See [docs/missing.md](docs/missing.md).
