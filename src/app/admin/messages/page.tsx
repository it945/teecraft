import type { Metadata } from "next";
import { MessageCard } from "@/components/admin/message-card";
import { db } from "@/db";
import { adminOnly } from "@/server/admin";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage() {
  await adminOnly();
  const messages = await db().listMessages();
  return (
    <>
      <h1 className="hm-h2">Messages</h1>
      {messages.length ? (
        <ul className="mt-8 border-t border-line">
          {messages.map((m) => (
            <MessageCard key={m.id} message={m} />
          ))}
        </ul>
      ) : (
        <p className="hm-p">No messages yet. What customers send from the contact page arrives here.</p>
      )}
    </>
  );
}
