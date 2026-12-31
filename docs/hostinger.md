# Putting TeeCraft online

You need the Hostinger plan with Web Apps, and a Stripe account. Do the steps in this order.

## 1. The database
1. In hPanel, open **Databases** and create a MySQL database with its own user and a strong password.
2. The address for the app is `mysql://USER:PASSWORD@127.0.0.1:3306/DATABASE`. Use `127.0.0.1`, not `localhost`.
   If the password has signs such as `@`, `:` or `/`, they must be written in URL form. A password of letters and digits avoids this.

The app makes its own tables on the first visit and fills them with the sample shop.

## 2. The app
1. In hPanel, add a **Node.js web app** and connect the private GitHub repository `teecraft`, branch `main`.
2. Settings: application type **Next.js**, Node.js version **24**, build script `build`, output directory `.next`.
3. Under **Environment variables**, add:

| Name | Value |
|---|---|
| `DATABASE_URL` | The address from step 1 |
| `SITE_URL` | The public address, such as `https://your-domain.com`, without `/` at the end |
| `ADMIN_SETUP_CODE` | A long code only you know, such as four random words |
| `STRIPE_SECRET_KEY` | From step 4. You can add it later |
| `STRIPE_WEBHOOK_SECRET` | From step 4. You can add it later |

4. Deploy. Then open `https://your-domain.com/api/health`. It should say `"ok":true,"data":"mysql"`.

## 3. Your admin account
Open `https://your-domain.com/admin`. Enter your name, your email, a password of at least 10 characters, and the setup code.
This works once. Afterwards you sign in at the same address, and you may delete `ADMIN_SETUP_CODE`.

## 4. Stripe
1. In the Stripe Dashboard, switch to **test mode** and copy the secret key into `STRIPE_SECRET_KEY`.
2. Under **Webhooks**, add the address `https://your-domain.com/api/stripe/webhook` with these events:
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`.
3. Copy its signing secret into `STRIPE_WEBHOOK_SECRET`, and deploy again.
4. Place an order with Stripe's test card. The order page should say "We print it next", and the stock should go down.

## 5. Your real prices
Until you do this, the shop shows "sample" beside every figure, stays out of search engines, and **refuses live payments**.

In the admin, open **Prices and stock**, enter your figures, tick **These are my real figures**, and save.
Then replace the Stripe test key and webhook secret with the live ones.

## Every day
Everything is at `https://your-domain.com/admin`:

- **Orders**: who ordered, the shirts front and back with sizes in centimetres, and the customers' pictures at full size.
  Set an order to Printing or Sent, and the customer's order page follows.
- **Messages**: what customers wrote, with their shirt.

The app does not send emails yet. See [missing.md](missing.md).

## If the build fails
- **It stops while processing CSS, or names Turbopack or glibc:** the build command must be `next build --webpack`. It is already set in `package.json`, so check that the build script in hPanel is `build`.
  Hostinger's advice for older versions, `experimental.turbopackPluginRuntimeStrategy: "workerThreads"` in `next.config.ts`, helps only a Turbopack build. Source:
  https://www.hostinger.com/support/how-to-fix-next-js-16-turbopack-build-errors-on-hostinger/
- **"The shop is resting":** the app cannot reach the database. Check `DATABASE_URL`, and that it uses `127.0.0.1`.
