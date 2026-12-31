import mysql from "mysql2/promise";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate, MIGRATIONS } from "@/db/migrations";
import { connectionOptions, createMysqlData } from "@/db/mysql";
import { dataContract } from "../shared/data-contract";

const url = process.env.TEST_DATABASE_URL;
const open: { close(): Promise<void> }[] = [];

/** These tests empty the database they are given, so its name must say it is for tests. */
async function emptyDatabase(address: string) {
  const name = new URL(address).pathname.slice(1);
  if (!name.includes("test")) throw new Error(`TEST_DATABASE_URL must point to a database with "test" in its name, not "${name}"`);
  const c = await mysql.createConnection(connectionOptions(address));
  await c.query("SET FOREIGN_KEY_CHECKS = 0");
  const [tables] = await c.query<mysql.RowDataPacket[]>("SHOW TABLES");
  for (const t of tables) await c.query(`DROP TABLE \`${Object.values(t)[0]}\``);
  await c.end();
}

if (!url) console.warn("Database tests skipped: TEST_DATABASE_URL is not set. GitHub runs them on every push.");

describe.skipIf(!url)("MySQL", () => {
  const address = url as string;
  afterAll(async () => {
    await Promise.all(open.map((d) => d.close()));
  });

  describe("keeps the same promises as the sample data", () =>
    dataContract(async () => {
      await emptyDatabase(address);
      const data = createMysqlData(address);
      open.push(data);
      return data;
    }));

  describe("its tables", () => {
    let c: mysql.Connection;
    beforeAll(async () => {
      await emptyDatabase(address);
      c = await mysql.createConnection(connectionOptions(address));
    });
    afterAll(() => c.end());

    it("are made once, and not again", async () => {
      expect(await migrate(c)).toEqual(MIGRATIONS.map((m) => m.id));
      expect(await migrate(c)).toEqual([]);
    });
    it("keep the owner's own prices when the app starts again", async () => {
      await c.query("UPDATE products SET price_cents = 2999, is_sample = 0 WHERE id = 'regular-tee'");
      await c.query("UPDATE settings SET delivery_cents = 700, is_sample = 0");
      await migrate(c);
      const data = createMysqlData(address);
      open.push(data);
      const catalog = await data.getCatalog();
      expect(catalog.products[0]).toMatchObject({ priceCents: 2999, isSample: false });
      expect(catalog.settings).toMatchObject({ deliveryCents: 700, isSample: false });
    });
    it("survive several copies of the app starting together", async () => {
      await emptyDatabase(address);
      const copies = [1, 2, 3].map(() => createMysqlData(address));
      open.push(...copies);
      const all = await Promise.all(copies.map((d) => d.getCatalog()));
      expect(all.map((x) => x.products.length)).toEqual([5, 5, 5]);
    });
  });
});
