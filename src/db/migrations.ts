import type { Connection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { SAMPLE_PRODUCTS, SAMPLE_SETTINGS, sampleStock } from "./sample-catalog";

/**
 * The tables, as steps that run once each, in order. To change a table, add a step:
 * never edit one that has already run on the live site.
 *
 * The SQL uses only what MySQL 8 and MariaDB share. Hostinger's documentation says
 * "MySQL" and does not name a version, and the tests run on both.
 */
export const MIGRATIONS: readonly { id: string; sql: readonly string[] }[] = [
  {
    id: "001-shop",
    sql: [
      `CREATE TABLE products (
        id VARCHAR(40) NOT NULL PRIMARY KEY,
        name VARCHAR(80) NOT NULL,
        price_cents INT UNSIGNED NOT NULL,
        position INT NOT NULL DEFAULT 0,
        is_sample TINYINT(1) NOT NULL DEFAULT 0
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      `CREATE TABLE stock (
        product_id VARCHAR(40) NOT NULL,
        size VARCHAR(4) NOT NULL,
        quantity INT UNSIGNED NOT NULL DEFAULT 0,
        PRIMARY KEY (product_id, size),
        CONSTRAINT stock_product FOREIGN KEY (product_id) REFERENCES products (id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      `CREATE TABLE settings (
        id TINYINT NOT NULL PRIMARY KEY,
        currency CHAR(3) NOT NULL,
        delivery_cents INT UNSIGNED NOT NULL,
        delivery_min_days INT UNSIGNED NOT NULL,
        delivery_max_days INT UNSIGNED NOT NULL,
        returns_days INT UNSIGNED NOT NULL,
        back_print_cents INT UNSIGNED NOT NULL,
        is_sample TINYINT(1) NOT NULL DEFAULT 0
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      `CREATE TABLE orders (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        token CHAR(32) NOT NULL,
        status VARCHAR(12) NOT NULL,
        email VARCHAR(254) NOT NULL,
        name VARCHAR(120) NOT NULL,
        street VARCHAR(200) NOT NULL,
        city VARCHAR(100) NOT NULL,
        state VARCHAR(60) NOT NULL,
        zip VARCHAR(10) NOT NULL,
        country CHAR(2) NOT NULL,
        currency CHAR(3) NOT NULL,
        items_cents INT UNSIGNED NOT NULL,
        delivery_cents INT UNSIGNED NOT NULL,
        total_cents INT UNSIGNED NOT NULL,
        stripe_session_id VARCHAR(255) NULL,
        stripe_payment_id VARCHAR(255) NULL,
        stock_short TINYINT(1) NOT NULL DEFAULT 0,
        is_sample TINYINT(1) NOT NULL DEFAULT 0,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        paid_at DATETIME NULL,
        UNIQUE KEY orders_token (token),
        KEY orders_status (status, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      `CREATE TABLE order_lines (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        order_id INT UNSIGNED NOT NULL,
        product_id VARCHAR(40) NOT NULL,
        product_name VARCHAR(80) NOT NULL,
        shirt_color CHAR(7) NOT NULL,
        size VARCHAR(4) NOT NULL,
        quantity INT UNSIGNED NOT NULL,
        unit_cents INT UNSIGNED NOT NULL,
        design_name VARCHAR(80) NOT NULL DEFAULT '',
        design LONGTEXT NOT NULL,
        KEY order_lines_order (order_id),
        CONSTRAINT order_lines_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      `CREATE TABLE uploads (
        id CHAR(36) NOT NULL PRIMARY KEY,
        content_type VARCHAR(40) NOT NULL,
        byte_length INT UNSIGNED NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        KEY uploads_created (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      // Pictures are stored in pieces, because shared hosting limits the size of one query.
      `CREATE TABLE upload_pieces (
        upload_id CHAR(36) NOT NULL,
        position INT UNSIGNED NOT NULL,
        bytes MEDIUMBLOB NOT NULL,
        PRIMARY KEY (upload_id, position),
        CONSTRAINT upload_pieces_upload FOREIGN KEY (upload_id) REFERENCES uploads (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      `CREATE TABLE order_uploads (
        order_id INT UNSIGNED NOT NULL,
        upload_id CHAR(36) NOT NULL,
        PRIMARY KEY (order_id, upload_id),
        CONSTRAINT order_uploads_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
        CONSTRAINT order_uploads_upload FOREIGN KEY (upload_id) REFERENCES uploads (id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      `CREATE TABLE messages (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        topic VARCHAR(12) NOT NULL,
        name VARCHAR(120) NOT NULL,
        email VARCHAR(254) NOT NULL,
        body TEXT NOT NULL,
        shirt LONGTEXT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    ],
  },
  {
    id: "002-admin",
    sql: [
      "ALTER TABLE orders ADD COLUMN stage VARCHAR(12) NOT NULL DEFAULT 'new'",
      "ALTER TABLE messages ADD COLUMN answered_at DATETIME NULL",
      // first_admin can hold the value 1 only once, so two setups at the same moment cannot both win.
      `CREATE TABLE users (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        role VARCHAR(12) NOT NULL,
        email VARCHAR(254) NOT NULL,
        name VARCHAR(120) NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        first_admin TINYINT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY users_email (email),
        UNIQUE KEY users_first_admin (first_admin)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      `CREATE TABLE sessions (
        token_hash CHAR(64) NOT NULL PRIMARY KEY,
        user_id INT UNSIGNED NOT NULL,
        expires_at DATETIME NOT NULL,
        KEY sessions_user (user_id),
        CONSTRAINT sessions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    ],
  },
];

/** Creates or updates the tables, and fills an empty shop with the sample catalog. */
export async function migrate(connection: Connection): Promise<string[]> {
  const ran: string[] = [];
  // Several copies of the app may start together; only one may change the tables.
  const [[lock]] = await connection.query<(RowDataPacket & { got: number | null })[]>("SELECT GET_LOCK('teecraft-migrate', 60) AS got");
  if (lock.got !== 1) throw new Error("Another copy of the app is still updating the database");
  try {
    await connection.query(
      "CREATE TABLE IF NOT EXISTS schema_migrations (id VARCHAR(80) NOT NULL PRIMARY KEY, ran_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
    );
    const [rows] = await connection.query<(RowDataPacket & { id: string })[]>("SELECT id FROM schema_migrations");
    const done = new Set(rows.map((r) => r.id));
    for (const step of MIGRATIONS) {
      if (done.has(step.id)) continue;
      for (const sql of step.sql) await connection.query(sql);
      await connection.execute("INSERT INTO schema_migrations (id) VALUES (?)", [step.id]);
      ran.push(step.id);
    }
    await fillEmptyShop(connection);
  } finally {
    await connection.query("SELECT RELEASE_LOCK('teecraft-migrate')");
  }
  return ran;
}

async function fillEmptyShop(connection: Connection) {
  const s = SAMPLE_SETTINGS;
  // INSERT IGNORE leaves the owner's own figures alone.
  await connection.execute<ResultSetHeader>(
    "INSERT IGNORE INTO settings (id, currency, delivery_cents, delivery_min_days, delivery_max_days, returns_days, back_print_cents, is_sample) VALUES (1, ?, ?, ?, ?, ?, ?, 1)",
    [s.currency, s.deliveryCents, s.deliveryMinDays, s.deliveryMaxDays, s.returnsDays, s.backPrintCents],
  );
  const [[{ n }]] = await connection.query<(RowDataPacket & { n: number })[]>("SELECT COUNT(*) AS n FROM products");
  if (Number(n) > 0) return;
  const stock = sampleStock();
  await connection.beginTransaction();
  try {
    for (const [position, p] of SAMPLE_PRODUCTS.entries()) {
      await connection.execute("INSERT INTO products (id, name, price_cents, position, is_sample) VALUES (?, ?, ?, ?, 1)", [p.id, p.name, p.priceCents, position]);
      for (const [size, quantity] of Object.entries(stock[p.id])) {
        await connection.execute("INSERT INTO stock (product_id, size, quantity) VALUES (?, ?, ?)", [p.id, size, quantity]);
      }
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  }
}
