import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chooseData } from "@/db";
import { connectionOptions } from "@/db/mysql";
import { createSampleData } from "@/db/sample";
import { anOrder, dataContract } from "../shared/data-contract";

describe("sample data", () => dataContract(async () => createSampleData()));

describe("sample data kept in a file", () => {
  it("still has orders, pictures and the admin after a restart", async () => {
    const file = join(mkdtempSync(join(tmpdir(), "teecraft-")), "sample.json");
    const before = createSampleData(file);
    const id = "0b0e7a52-6d0f-4a55-9a55-0d8d8c1f0a11";
    await before.saveUpload({ id, contentType: "image/png", bytes: new Uint8Array([1, 2, 255]) });
    const order = await before.createOrder(anOrder({ uploadIds: [id] }));
    await before.createFirstAdmin({ email: "owner@example.com", name: "Owner", passwordHash: "x" });
    const after = createSampleData(file);
    expect(await after.getOrderByToken(order.token)).toEqual(order);
    expect((await after.getUpload(id))?.bytes).toEqual(new Uint8Array([1, 2, 255]));
    expect(await after.hasAdmin()).toBe(true);
  });
});

describe("choosing the data", () => {
  it("uses sample data for local work", () => {
    expect(chooseData({ NODE_ENV: "development" }).source).toBe("sample");
  });
  it("uses MySQL as soon as it has an address", () => {
    expect(chooseData({ NODE_ENV: "development", DATABASE_URL: "mysql://u:p@127.0.0.1:3306/x" }).source).toBe("mysql");
  });
  it("trusts the MySQL handshake on the same machine only", () => {
    expect(connectionOptions("mysql://u:p@127.0.0.1:3306/x").allowPublicKeyRetrieval).toBe(true);
    expect(connectionOptions("mysql://u:p@db.example.com:3306/x").allowPublicKeyRetrieval).toBe(false);
  });
  it("never runs a live site on sample data by accident", () => {
    expect(() => chooseData({ NODE_ENV: "production" })).toThrow(/DATABASE_URL/);
  });
});
