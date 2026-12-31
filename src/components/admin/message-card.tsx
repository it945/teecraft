"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ShirtView } from "@/components/shirt/shirt-view";
import type { Message } from "@/db";
import { TOPICS } from "@/lib/forms";
import { post } from "@/shop/send";
import { LOST } from "./header";
import { When } from "./when";

export function MessageCard({ message: m }: { message: Message }) {
  const router = useRouter();
  const [failed, setFailed] = useState("");
  const [busy, setBusy] = useState(false);
  const topic = TOPICS.find((t) => t.id === m.topic)?.label ?? "Message";
  const toggle = async () => {
    setBusy(true);
    setFailed("");
    const answer = await post("/api/admin/answered", { id: m.id, answered: !m.answered }, LOST);
    setBusy(false);
    if (answer.ok) router.refresh();
    else setFailed(answer.error);
  };
  return (
    <li className="grid gap-6 border-b border-line py-6 desk:grid-cols-[minmax(0,1fr)_160px]">
      <div className="min-w-0">
        <h2 className="font-medium [overflow-wrap:anywhere]">
          {m.name}, about {topic.toLowerCase()}
        </h2>
        <p className="text-small text-soft">
          <When date={m.createdAt} />
          {m.answered && ", answered"}
        </p>
        <p className="mt-3 max-w-[60ch] whitespace-pre-wrap [overflow-wrap:anywhere]">{m.text}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-8">
          <a className="tc-link [overflow-wrap:anywhere]" href={`mailto:${m.email}?subject=${encodeURIComponent("Your message to TeeCraft")}`}>
            Answer {m.email}
          </a>
          <button type="button" className="tc-link cursor-pointer" disabled={busy} onClick={() => void toggle()}>
            {m.answered ? "Mark as not answered" : "Mark as answered"}
          </button>
        </div>
        {failed && (
          <p role="alert" className="po-err">
            {failed}
          </p>
        )}
      </div>
      {m.shirt && (
        <figure className="w-40">
          <div className="relative aspect-[800/830] w-full">
            <ShirtView cut={m.shirt.cut} shirt={m.shirt.color} items={m.shirt.items} />
          </div>
          <figcaption className="text-center text-small text-soft">Size {m.shirt.size}</figcaption>
        </figure>
      )}
    </li>
  );
}
