import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { ContactForm } from "@/components/pages/contact-form";
import { CartDrawer } from "@/components/site/cart-drawer";
import { createSampleData } from "@/db/sample";
import type { Catalog } from "@/lib/shop";
import { RIDGE } from "@/lib/design/prints";
import { ShopProvider } from "@/shop/provider";
import { ShopStore } from "@/shop/store";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh: vi.fn() }), usePathname: () => "/" }));

let catalog: Catalog;
let store: ShopStore;
async function open(page: ReactNode) {
  const start = vi.spyOn(ShopStore.prototype, "start");
  render(<ShopProvider catalog={catalog}>{page}</ShopProvider>);
  store = start.mock.contexts.at(-1) as ShopStore;
  await waitFor(() => expect(store.state.restored).toBe(true));
}
const ridge = { cut: RIDGE.cut, shirt: RIDGE.shirt, items: RIDGE.items, design: RIDGE.name, size: "M" as const, qty: 1 };

beforeEach(async () => {
  catalog = await createSampleData().getCatalog();
  push.mockReset();
  vi.stubGlobal("fetch", vi.fn());
});

describe("the cart", () => {
  it("adds, counts, removes and puts back", async () => {
    await open(<CartDrawer />);
    act(() => void store.addToCart(ridge));
    act(() => void store.addToCart(ridge));
    const cart = screen.getByRole("dialog", { name: "Your cart" });
    expect(within(cart).getAllByRole("article")).toHaveLength(1);
    expect(cart).toHaveTextContent("$53.00");
    await userEvent.click(within(cart).getByRole("button", { name: "One more" }));
    expect(cart).toHaveTextContent("$77.00");
    await userEvent.click(within(cart).getByRole("button", { name: "Remove" }));
    expect(cart).toHaveTextContent("Your cart is empty");
    await userEvent.click(within(cart).getByRole("button", { name: "Put it back" }));
    expect(cart).toHaveTextContent("$77.00");
  });
  it("never holds more than there is", async () => {
    await open(<CartDrawer />);
    act(() => void store.addToCart({ ...ridge, size: "L", qty: 4 }));
    expect(screen.getByRole("button", { name: "One more" })).toBeDisabled();
    let added = true;
    act(() => void (added = store.addToCart({ ...ridge, size: "L" })));
    expect(added).toBe(false);
    expect(store.state.cart[0].qty).toBe(4);
  });
});

describe("the checkout", () => {
  it("points to every missing answer and sends nothing", async () => {
    await open(<CheckoutForm cancelled={false} />);
    act(() => void store.addToCart(ridge));
    await userEvent.click(screen.getByRole("button", { name: "Place order" }));
    expect(screen.getByLabelText("Email")).toHaveFocus();
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription(/add your email/);
    expect(document.querySelectorAll(".po-err")).toHaveLength(6);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("keeps what was typed when the connection drops, then goes through", async () => {
    await open(<CheckoutForm cancelled={false} />);
    act(() => void store.addToCart(ridge));
    for (const [label, value] of Object.entries({ Email: "name@example.com", "Full name": "Your Name", "Street and apartment": "123 Example St", City: "Redmond", State: "WA", "ZIP code": "98052" }))
      await userEvent.type(screen.getByLabelText(label), value);
    vi.mocked(fetch).mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await userEvent.click(screen.getByRole("button", { name: "Place order" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("connection dropped");
    expect(screen.getByLabelText("City")).toHaveValue("Redmond");
    vi.mocked(fetch).mockResolvedValueOnce(Response.json({ url: "/order/abc" }));
    await userEvent.click(screen.getByRole("button", { name: "Place order" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/order/abc"));
    const sent = JSON.parse(vi.mocked(fetch).mock.calls[1][1]?.body as string);
    expect(sent.lines[0]).not.toHaveProperty("id");
    expect(sent.form.zip).toBe("98052");
  });
  it("says so when a payment was cancelled, and when the cart is empty", async () => {
    await open(<CheckoutForm cancelled />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Your cart is empty");
    act(() => void store.addToCart(ridge));
    expect(screen.getByRole("alert")).toHaveTextContent("Nothing was charged");
  });
});

describe("the contact form", () => {
  it("checks, sends and thanks", async () => {
    await open(<ContactForm />);
    await userEvent.click(screen.getByRole("button", { name: "Send message" }));
    expect(document.querySelectorAll(".po-err")).toHaveLength(4);
    await userEvent.click(screen.getByLabelText("My design"));
    await userEvent.type(screen.getByLabelText("Your name"), "Your Name");
    await userEvent.type(screen.getByLabelText("Email"), "name@example.com");
    await userEvent.type(screen.getByLabelText("Your message"), "Will thin lines print well?");
    expect(document.querySelectorAll(".po-err")).toHaveLength(0);
    vi.mocked(fetch).mockResolvedValueOnce(Response.json({ ok: true }));
    await userEvent.click(screen.getByRole("button", { name: "Send message" }));
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("Thank you, Your Name.");
    expect(store.state.note).toEqual({ who: "Your Name", mail: "name@example.com" });
  });
});

describe("undo", () => {
  it("steps back to the sample and forward again", async () => {
    await open(null);
    act(() => store.finishLine([[10, 10], [60, 60], [90, 20]], true));
    expect(store.state.items).toHaveLength(1);
    expect(store.state.sample).toBe(false);
    act(() => store.undo());
    expect(store.state.items).toEqual(RIDGE.items);
    expect(store.state.sample).toBe(true);
    act(() => store.redo());
    expect(store.state.items[0].type).toBe("draw");
  });
  it("counts typing as one step", async () => {
    await open(null);
    act(() => void store.addWords({ text: "" }));
    for (const text of ["S", "Su", "Sun"]) act(() => store.edit({ text }, true));
    expect(store.state.past).toHaveLength(2);
  });
});
