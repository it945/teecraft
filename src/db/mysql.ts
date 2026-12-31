import { randomBytes } from "node:crypto";
import mysql, { type Pool, type PoolConnection, type PoolOptions, type ResultSetHeader, type RowDataPacket } from "mysql2/promise";
import { CUT_IDS, SIZES, type CutId, type Item, type Size } from "@/lib/design/types";
import type { Stock } from "@/lib/shop";
import { migrate } from "./migrations";
import type { Order, OrderStatus, ShopData } from "./types";

const PIECE = 512 * 1024;
/** Pictures that never became an order are removed after this many days. */
const KEEP_UNUSED_DAYS = 2;

type Row<T> = RowDataPacket & T;
type OrderRow = Row<{
  id: number; token: string; status: OrderStatus; email: string; name: string; street: string; city: string; state: string; zip: string;
  country: string; currency: string; items_cents: number; delivery_cents: number; total_cents: number; stripe_session_id: string | null;
  stock_short: number; is_sample: number; created_at: Date; paid_at: Date | null;
}>;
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
  };
}
