/** Where a paid order is in the shop. Only the admin moves it. */
export const STAGES = ["new", "printing", "sent"] as const;
export type Stage = (typeof STAGES)[number];
export const STAGE_NAMES: Record<Stage, string> = { new: "New", printing: "Printing", sent: "Sent" };

export const ORDER_VIEWS = ["open", "sent", "unpaid", "all"] as const;
export type OrderView = (typeof ORDER_VIEWS)[number];
export const VIEW_NAMES: Record<OrderView, string> = { open: "To do", sent: "Sent", unpaid: "Not paid", all: "All" };

export const ORDERS_PER_PAGE = 25;
export const MIN_PASSWORD = 10;
