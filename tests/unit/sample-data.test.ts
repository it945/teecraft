import { describe, expect, it } from "vitest";
import { chooseData } from "@/db";
import { createSampleData } from "@/db/sample";
import { dataContract } from "../shared/data-contract";

describe("sample data", () => dataContract(async () => createSampleData()));

describe("choosing the data", () => {
  it("uses sample data for local work", () => {
    expect(chooseData({ NODE_ENV: "development" }).source).toBe("sample");
  });
  it("uses MySQL as soon as it has an address", () => {
    expect(chooseData({ NODE_ENV: "development", DATABASE_URL: "mysql://u:p@127.0.0.1:3306/x" }).source).toBe("mysql");
  });
  it("never runs a live site on sample data by accident", () => {
    expect(() => chooseData({ NODE_ENV: "production" })).toThrow(/DATABASE_URL/);
  });
});
