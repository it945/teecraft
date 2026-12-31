@AGENTS.md

# TeeCraft: rules for working on this project

A shop for custom tee shirts. The customer draws on the shirt, adds words or a picture, and buys it.
`BRIEF.md` is the owner's brief, word for word. `PRODUCT.md` holds the product facts
and the look the owner chose on 31 December 2026, live cloth. The canvas shows the look before that, and still the first ideas for each page:
https://claude.ai/artifact/FU6fhbrLLUYNkWGhGf5TSp

## Never
- Never invent a fact. Write `[MISSING: what you need]` on the page and tell the owner. Placeholder figures live in the
  database with `is_sample = 1`, and the page shows the word "sample" beside them.
- Never put a password, key or real customer detail in the code, in `.env.example` or in GitHub.
- Never read or write the database outside `src/db`. Use `db()` from `@/db`. The linter stops other imports.
- Never trust a price from the browser. `src/server/orders.ts` works out every amount.
- Never edit a step in `src/db/migrations.ts` that has already run on the live site. Add a new one.

## Roles
- **Customer**: a guest. No account, no sign-in, anywhere. Do not add one unless the owner asks.
- **Admin**: the owner's account at `/admin`. Sees every order and message, and changes prices, stock and terms.
- Every admin page starts with `await adminOnly()`, and `/api/admin/[action]` checks `currentAdmin()` first. A layout alone protects nothing.
- Passwords are stored only as a salted scrypt hash. The browser holds a random key, the database only its fingerprint.

## Commands
| Command | What it does |
|---|---|
| `npm run dev` | Runs the shop on http://localhost:3000, on sample data kept in `.data/` |
| `npm run check` | Lint, types, tests and build: run it before every push |
| `npm run test:e2e` | Walks through the built shop in Chrome (build first) |
| `npm run test:db` | Tests MySQL. Needs `TEST_DATABASE_URL`, and empties that database. GitHub runs it on every push |

## Where things are
- `src/app`: pages and API routes. `src/components`: what they show.
- `src/shop`: what the customer has made (design, cart, forms). Change it only through `store`. It is saved in their browser.
- `src/lib/design`: shirts, letters, graphics and checks. No browser code, so the server and the tests use it too.
- `src/server`: orders, Stripe, limits. `src/db`: the only place with SQL.

## Design
- The look is "live cloth", chosen by the owner: shirts stand on a dark green stage and look like real fabric. `PRODUCT.md` has the direction.
- Tokens are in `src/app/globals.css`. Use them by name (`bg-main`, `text-lead`). Add no colors. Accent gold is never text on a light background.
- `tc-night` puts a part of the page on the dark stage: the same token names take their light partners there. `tc-wall` adds the lit wall.
- Shirts: `ShirtView` with `cloth`, or `ClothTee` where the print can be edited. `src/components/cloth` draws the light with WebGL over the shirt and its print. Without a graphics chip the drawn shirt shows. The folds are a picture made by `scripts/bake-folds.mjs`.
- Marcellus for headings, always regular weight. Anek Latin for text. Square corners. Transitions 250 to 300 ms, and none with reduced motion.
- Class prefixes in `src/styles`: `tc` controls, `cl` cloth, `hm` home, `st` studio, `po` checkout, `ab` about, `ct` contact, `sh` shop.
- Touch targets at least 48 px. No sideways scroll from 320 px up. The browser tests check both.
- Plain, polite words. Buttons name the action, such as "Add to cart". No filler words, invented reviews or numbers.

## Hosting
- Hostinger builds with `next build --webpack`, because its servers cannot run Turbopack builds of Next.js 16.3.3 and newer.
  Keep `next.config.ts` a plain object. Keep Tailwind on PostCSS, which works with both builders.
- Hostinger runs Node.js up to version 24. Details: `docs/hostinger.md`.
