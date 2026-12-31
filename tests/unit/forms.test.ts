import { describe, expect, it } from "vitest";
import { createSampleData } from "@/db/sample";
import { checkAddress, checkNote } from "@/lib/forms";
import { isSampleShop, money, unitPrice } from "@/lib/shop";

const address = { mail: "name@example.com", name: "Your Name", street: "123 Example St", city: "Redmond", state: "WA", zip: "98052" };
const note = { topic: "design", who: "Your Name", mail: "name@example.com", text: "Hello" };

describe("the address form", () => {
  it("accepts a full address, a long ZIP code and spaces around answers", () => {
    expect(checkAddress(address)).toEqual({});
    expect(checkAddress({ ...address, zip: " 98052-1234 ", mail: " name@example.com " })).toEqual({});
  });
  it("asks for all six answers when it is empty", () => {
    expect(Object.keys(checkAddress({}))).toHaveLength(6);
    expect(checkAddress({ ...address, name: "   " })).toHaveProperty("name");
  });
  it.each(["name", "name@", "name@example", "a b@example.com"])("spots the unfinished email %s", (mail) => {
    expect(checkAddress({ ...address, mail }).mail).toContain("unfinished");
  });
});

describe("the contact form", () => {
  it("accepts a complete message", () => expect(checkNote(note)).toEqual({}));
  it("needs a topic it knows", () => expect(checkNote({ ...note, topic: "spam" })).toHaveProperty("topic"));
  it("limits the length of a message", () => expect(checkNote({ ...note, text: "x".repeat(4001) })).toHaveProperty("text"));
});

describe("prices", () => {
  it("adds the print on the back once", async () => {
    const catalog = await createSampleData().getCatalog();
    expect(unitPrice(catalog, "tank-top", [{ side: "front" }])).toBe(2200);
    expect(unitPrice(catalog, "tank-top", [{ side: "back" }, { side: "back" }])).toBe(2600);
    expect(isSampleShop(catalog)).toBe(true);
    expect(money(2900)).toBe("$29.00");
  });
});
