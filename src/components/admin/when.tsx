"use client";

import { useSyncExternalStore } from "react";

const never = () => () => undefined;

/** A date in the admin's own time zone. The server does not know it, so it first shows UTC. */
export function When({ date }: { date: Date }) {
  const here = useSyncExternalStore(never, () => true, () => false);
  const text = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: here ? undefined : "UTC" }).format(date);
  return <time dateTime={date.toISOString()}>{text}</time>;
}
