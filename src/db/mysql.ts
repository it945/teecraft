import { randomBytes } from "node:crypto";
import mysql, { type Pool, type PoolConnection, type PoolOptions, type ResultSetHeader, type RowDataPacket } from "mysql2/promise";
import { CUT_IDS, SIZES, type CutId, type Item, type Size } from "@/lib/design/types";
import { ORDERS_PER_PAGE, type OrderView, type Stage } from "@/lib/orders";
import type { Stock } from "@/lib/shop";
import { migrate } from "./migrations";
import type { NewMessage, Order, OrderStatus, ShopData } from "./types";

const PIECE = 512 * 1024;
/** Pictures that never became an order are removed after this many days. */
const KEEP_UNUSED_DAYS = 2;

type Row<T> = RowDataPacket & T;
type OrderRow = Row<{
  id: number; token: string; status: OrderStatus; stage: Stage; email: string; name: string; street: string; city: string; state: string; zip: string;
  country: string; currency: string; items_cents: number; delivery_cents: number; total_cents: number; stripe_session_id: string | null;
  stock_short: number; is_sample: number; created_at: Date; paid_at: Date | null;
}>;
type AdminRow = Row<{ id: number; email: string; name: string; password_hash: string }>;

const VIEWS: Record<OrderView, string> = {
  open: "o.status IN ('paid', 'sample') AND o.stage <> 'sent'",
  sent: "o.status IN ('paid', 'sample') AND o.stage = 'sent'",
  unpaid: "o.status IN ('pending', 'cancelled')",
  all: "1 = 1",
};

type LineRow = Row<{
  product_id: CutId; product_name: string; shirt_color: string; size: Size; quantity: number; unit_cents: number; design_name: string; design: string;
}>;

/**
 * MySQL 8 may ask for its public key before it accepts a password. On the same machine, as on
 * Hostinger, nobody can stand in between, so that is safe. Over a network it is not, and there the
 * library asks for an encrypted connection instead. MariaDB does not need this.
 */
export function connectionOptions(url: string): PoolOptions {
  const host = new URL(url).hostname;
  return { uri: url, allowPublicKeyRetrieval: ["127.0.0.1", "localhost", "[::1]"].includes(host) };
}

export function createMysqlData(url: string): ShopData & { close(): Promise<void> } {
  const pool: Pool = mysql.createPool({
    ...connectionOptions(url),
    // Shared hosting allows few connections, and one app needs few.
    connectionLimit: 5,
    waitForConnections: true,
    enableKeepAlive: true,
    connectTimeout: 10_000,
    charset: "utf8mb4",
    timezone: "Z",
  });

  // Tables are created on first use, because Hostinger has no way to run a command after a deploy.
  let ready: Promise<void> | null = null;
  const prepare = () => {
    ready ??= (async () => {
      const connection = await pool.getConnection();
      try {
        const ran = await migrate(connection);
        if (ran.length) console.info(`Database updated: ${ran.join(", ")}`);
      } finally {
        connection.release();
      }
    })().catch((error) => {
      ready = null; // try again on the next request
      throw error;
    });
    return ready;
  };

  const rows = async <T>(sql: string, values: (string | number | null)[] = []) => {
    await prepare();
    const [out] = await pool.execute<Row<T>[]>(sql, values);
    return out;
  };
  const run = async (sql: string, values: (string | number | null)[] = []) => {
    await prepare();
    const [out] = await pool.execute<ResultSetHeader>(sql, values);
    return out;
  };
  const together = async <T>(work: (c: PoolConnection) => Promise<T>): Promise<T> => {
    await prepare();
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const out = await work(connection);
      await connection.commit();
      return out;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  };

  const readOrder = async (column: "id" | "token", value: string | number): Promise<Order | null> => {
    const [o] = await rows<OrderRow>(`SELECT * FROM orders WHERE ${column} = ?`, [value]);
    if (!o) return null;
    const lines = await rows<LineRow>("SELECT * FROM order_lines WHERE order_id = ? ORDER BY id", [o.id]);
    return {
      id: o.id,
      number: `TC-${1000 + o.id}`,
      token: o.token,
      status: o.status,
      stage: o.stage,
      address: { email: o.email, name: o.name, street: o.street, city: o.city, state: o.state, zip: o.zip, country: o.country },
      currency: o.currency,
      itemsCents: o.items_cents,
      deliveryCents: o.delivery_cents,
      totalCents: o.total_cents,
      stripeSessionId: o.stripe_session_id,
      stockShort: !!o.stock_short,
      isSample: !!o.is_sample,
      createdAt: o.created_at,
      paidAt: o.paid_at,
      lines: lines.map((l) => ({
        productId: l.product_id,
        productName: l.product_name,
        shirtColor: l.shirt_color,
        size: l.size,
        quantity: l.quantity,
        unitCents: l.unit_cents,
        designName: l.design_name,
        items: JSON.parse(l.design) as Item[],
      })),
    };
  };

  return {
    source: "mysql",
    async close() {
      await pool.end();
    },
    async ping() {
      await rows("SELECT 1 AS ok");
    },
    async getCatalog() {
      const [products, stockRows, settings] = await Promise.all([
        rows<{ id: string; name: string; price_cents: number; is_sample: number }>("SELECT id, name, price_cents, is_sample FROM products ORDER BY position, id"),
        rows<{ product_id: string; size: string; quantity: number }>("SELECT product_id, size, quantity FROM stock"),
        rows<{
          currency: string; delivery_cents: number; delivery_min_days: number; delivery_max_days: number; returns_days: number; back_print_cents: number; is_sample: number;
        }>("SELECT * FROM settings WHERE id = 1"),
      ]);
      const stock = Object.fromEntries(CUT_IDS.map((id) => [id, Object.fromEntries(SIZES.map((s) => [s, 0]))])) as Stock;
      for (const r of stockRows) {
        if (r.product_id in stock && SIZES.includes(r.size as Size)) stock[r.product_id as CutId][r.size as Size] = r.quantity;
      }
      const s = settings[0];
      return {
        source: "mysql",
        // The app can only draw the cuts it knows, so an unknown row is left out.
        products: products
          .filter((p) => (CUT_IDS as readonly string[]).includes(p.id))
          .map((p) => ({ id: p.id as CutId, name: p.name, priceCents: p.price_cents, isSample: !!p.is_sample })),
        stock,
        settings: {
          currency: s.currency,
          deliveryCents: s.delivery_cents,
          deliveryMinDays: s.delivery_min_days,
          deliveryMaxDays: s.delivery_max_days,
          returnsDays: s.returns_days,
          backPrintCents: s.back_print_cents,
          isSample: !!s.is_sample,
        },
      };
    },
    async createOrder(order) {
      const itemsCents = order.lines.reduce((n, l) => n + l.unitCents * l.quantity, 0);
      const a = order.address;
      const id = await together(async (c) => {
        const [made] = await c.execute<ResultSetHeader>(
          `INSERT INTO orders (token, status, email, name, street, city, state, zip, country, currency, items_cents, delivery_cents, total_cents, is_sample, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())`,
          [
            randomBytes(16).toString("hex"), order.status, a.email, a.name, a.street, a.city, a.state, a.zip, a.country, order.currency,
            itemsCents, order.deliveryCents, itemsCents + order.deliveryCents, order.isSample ? 1 : 0,
          ],
        );
        for (const l of order.lines) {
          await c.execute(
            "INSERT INTO order_lines (order_id, product_id, product_name, shirt_color, size, quantity, unit_cents, design_name, design) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [made.insertId, l.productId, l.productName, l.shirtColor, l.size, l.quantity, l.unitCents, l.designName, JSON.stringify(l.items)],
          );
        }
        for (const upload of order.uploadIds) {
          await c.execute("INSERT INTO order_uploads (order_id, upload_id) VALUES (?, ?)", [made.insertId, upload]);
        }
        return made.insertId;
      });
      const made = await readOrder("id", id);
      if (!made) throw new Error("The new order could not be read back");
      return made;
    },
    getOrderByToken: (token) => readOrder("token", token),
    getOrderById: (id) => readOrder("id", id),
    async setCheckoutSession(orderId, sessionId) {
      await run("UPDATE orders SET stripe_session_id = ? WHERE id = ?", [sessionId, orderId]);
    },
    async markPaid(orderId, paymentId) {
      await together(async (c) => {
        // Only the first call changes the row, so stock is taken once even if Stripe repeats itself.
        const [done] = await c.execute<ResultSetHeader>(
          "UPDATE orders SET status = 'paid', stripe_payment_id = ?, paid_at = UTC_TIMESTAMP() WHERE id = ? AND status <> 'paid'",
          [paymentId, orderId],
        );
        if (!done.affectedRows) return;
        const [lines] = await c.execute<LineRow[]>("SELECT product_id, size, quantity FROM order_lines WHERE order_id = ?", [orderId]);
        for (const l of lines) {
          const [taken] = await c.execute<ResultSetHeader>(
            "UPDATE stock SET quantity = quantity - ? WHERE product_id = ? AND size = ? AND quantity >= ?",
            [l.quantity, l.product_id, l.size, l.quantity],
          );
          if (!taken.affectedRows) {
            await c.execute("UPDATE stock SET quantity = 0 WHERE product_id = ? AND size = ?", [l.product_id, l.size]);
            await c.execute("UPDATE orders SET stock_short = 1 WHERE id = ?", [orderId]);
          }
        }
      });
    },
    async markCancelled(orderId) {
      await run("UPDATE orders SET status = 'cancelled' WHERE id = ? AND status = 'pending'", [orderId]);
    },
    async saveMessage(m) {
      const made = await run("INSERT INTO messages (topic, name, email, body, shirt, created_at) VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP())", [
        m.topic, m.name, m.email, m.text, m.shirt ? JSON.stringify(m.shirt) : null,
      ]);
      return made.insertId;
    },
    async saveUpload(upload) {
      await run(
        `DELETE FROM uploads WHERE created_at < UTC_TIMESTAMP() - INTERVAL ${KEEP_UNUSED_DAYS} DAY AND NOT EXISTS (SELECT 1 FROM order_uploads o WHERE o.upload_id = uploads.id)`,
      );
      await together(async (c) => {
        const [made] = await c.execute<ResultSetHeader>("INSERT IGNORE INTO uploads (id, content_type, byte_length, created_at) VALUES (?, ?, ?, UTC_TIMESTAMP())", [
          upload.id, upload.contentType, upload.bytes.byteLength,
        ]);
        if (!made.affectedRows) return;
        for (let at = 0, n = 0; at < upload.bytes.byteLength; at += PIECE, n++) {
          await c.execute("INSERT INTO upload_pieces (upload_id, position, bytes) VALUES (?, ?, ?)", [upload.id, n, Buffer.from(upload.bytes.subarray(at, at + PIECE))]);
        }
      });
    },
    async getUpload(id) {
      const [head] = await rows<{ content_type: string }>("SELECT content_type FROM uploads WHERE id = ?", [id]);
      if (!head) return null;
      const pieces = await rows<{ bytes: Buffer }>("SELECT bytes FROM upload_pieces WHERE upload_id = ? ORDER BY position", [id]);
      return { id, contentType: head.content_type, bytes: new Uint8Array(Buffer.concat(pieces.map((p) => p.bytes))) };
    },
    async orderHasUpload(token, uploadId) {
      const found = await rows("SELECT 1 AS ok FROM order_uploads u JOIN orders o ON o.id = u.order_id WHERE o.token = ? AND u.upload_id = ?", [token, uploadId]);
      return found.length > 0;
    },
    async missingUploads(ids) {
      if (!ids.length) return [];
      const found = await rows<{ id: string }>(`SELECT id FROM uploads WHERE id IN (${ids.map(() => "?").join(", ")})`, ids);
      const have = new Set(found.map((r) => r.id));
      return ids.filter((id) => !have.has(id));
    },

    async listOrders(view, search, page) {
      // Both are fixed whole numbers, never text from the visitor.
      const limit = `LIMIT ${ORDERS_PER_PAGE} OFFSET ${ORDERS_PER_PAGE * (Math.max(1, Math.trunc(page) || 1) - 1)}`;
      const number = /^\s*(?:tc-?)?(\d+)\s*$/i.exec(search)?.[1];
      const like = `%${search.trim().replace(/[\\%_]/g, "\\$&")}%`;
      const where = `${VIEWS[view]}${search.trim() ? " AND (o.name LIKE ? OR o.email LIKE ? OR o.id = ?)" : ""}`;
      const values = search.trim() ? [like, like, number ? Number(number) - 1000 : 0] : [];
      const [found, [count]] = await Promise.all([
        rows<OrderRow & { shirts: string | number | null }>(
          `SELECT o.*, (SELECT SUM(l.quantity) FROM order_lines l WHERE l.order_id = o.id) AS shirts FROM orders o WHERE ${where} ORDER BY o.id DESC ${limit}`,
          values,
        ),
        rows<{ n: number }>(`SELECT COUNT(*) AS n FROM orders o WHERE ${where}`, values),
      ]);
      return {
        total: Number(count.n),
        orders: found.map((o) => ({
          id: o.id, number: `TC-${1000 + o.id}`, status: o.status, stage: o.stage, totalCents: o.total_cents, currency: o.currency, createdAt: o.created_at,
          stockShort: !!o.stock_short, isSample: !!o.is_sample, name: o.name, email: o.email, shirts: Number(o.shirts ?? 0),
        })),
      };
    },
    async setStage(orderId, stage) {
      await run("UPDATE orders SET stage = ? WHERE id = ? AND status IN ('paid', 'sample')", [stage, orderId]);
    },
    async listMessages() {
      const found = await rows<{ id: number; topic: string; name: string; email: string; body: string; shirt: string | null; answered_at: Date | null; created_at: Date }>(
        "SELECT * FROM messages ORDER BY (answered_at IS NOT NULL), id DESC LIMIT 200",
      );
      return found.map((m) => ({
        id: m.id, topic: m.topic, name: m.name, email: m.email, text: m.body, answered: !!m.answered_at, createdAt: m.created_at,
        shirt: m.shirt ? (JSON.parse(m.shirt) as NewMessage["shirt"]) : null,
      }));
    },
    async setAnswered(messageId, answered) {
      await run(`UPDATE messages SET answered_at = ${answered ? "UTC_TIMESTAMP()" : "NULL"} WHERE id = ?`, [messageId]);
    },
    async saveCatalog({ prices, stock, settings: s, isSample }) {
      await together(async (c) => {
        const sample = isSample ? 1 : 0;
        for (const p of prices) await c.execute("UPDATE products SET price_cents = ?, is_sample = ? WHERE id = ?", [p.priceCents, sample, p.id]);
        for (const [id, sizes] of Object.entries(stock)) {
          for (const [size, quantity] of Object.entries(sizes)) {
            await c.execute("INSERT INTO stock (product_id, size, quantity) SELECT id, ?, ? FROM products WHERE id = ? ON DUPLICATE KEY UPDATE quantity = ?", [size, quantity, id, quantity]);
          }
        }
        await c.execute(
          "UPDATE settings SET currency = ?, delivery_cents = ?, delivery_min_days = ?, delivery_max_days = ?, returns_days = ?, back_print_cents = ?, is_sample = ? WHERE id = 1",
          [s.currency, s.deliveryCents, s.deliveryMinDays, s.deliveryMaxDays, s.returnsDays, s.backPrintCents, sample],
        );
      });
    },
    async waiting() {
      const [[orders], [messages]] = await Promise.all([
        rows<{ n: number }>(`SELECT COUNT(*) AS n FROM orders o WHERE ${VIEWS.open}`),
        rows<{ n: number }>("SELECT COUNT(*) AS n FROM messages WHERE answered_at IS NULL"),
      ]);
      return { orders: Number(orders.n), messages: Number(messages.n) };
    },
    async hasAdmin() {
      return (await rows("SELECT id FROM users WHERE role = 'admin' LIMIT 1")).length > 0;
    },
    async createFirstAdmin(admin) {
      try {
        await run("INSERT INTO users (role, email, name, password_hash, first_admin) VALUES ('admin', ?, ?, ?, 1)", [admin.email, admin.name, admin.passwordHash]);
        return true;
      } catch (error) {
        if ((error as { code?: string }).code === "ER_DUP_ENTRY") return false;
        throw error;
      }
    },
    async findAdmin(email) {
      const [u] = await rows<AdminRow>("SELECT * FROM users WHERE email = ? AND role = 'admin'", [email]);
      return u ? { id: u.id, email: u.email, name: u.name, passwordHash: u.password_hash } : null;
    },
    async setPassword(adminId, passwordHash) {
      await together(async (c) => {
        await c.execute("UPDATE users SET password_hash = ? WHERE id = ?", [passwordHash, adminId]);
        await c.execute("UPDATE sessions SET expires_at = UTC_TIMESTAMP() WHERE user_id = ?", [adminId]);
      });
    },
    async startSession(adminId, tokenHash, expiresAt) {
      await prepare();
      await pool.execute("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)", [tokenHash, adminId, expiresAt]);
    },
    async findSession(tokenHash) {
      const [u] = await rows<AdminRow>(
        "SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP() AND u.role = 'admin'",
        [tokenHash],
      );
      return u ? { id: u.id, email: u.email, name: u.name } : null;
    },
    async endSession(tokenHash) {
      await run("UPDATE sessions SET expires_at = UTC_TIMESTAMP() WHERE token_hash = ?", [tokenHash]);
    },
  };
}
