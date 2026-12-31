"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { STAGE_NAMES, STAGES, type Stage } from "@/lib/orders";
import { post } from "@/shop/send";
import { LOST } from "./header";

/** Moves an order along. The customer's order page follows. */
export function StagePicker({ id, stage }: { id: number; stage: Stage }) {
  const router = useRouter();
  const [now, setNow] = useState(stage);
  const [failed, setFailed] = useState("");
  const move = async (next: Stage) => {
    if (next === now) return;
    const before = now;
    setNow(next); // shown at once, and put back if it did not work
    setFailed("");
    const answer = await post("/api/admin/stage", { id, stage: next }, LOST);
    if (answer.ok) return router.refresh();
    setNow(before);
    setFailed(answer.error);
  };
  return (
    <div>
      <p className="pb-2 font-medium" id="stage-label">
        This order is
      </p>
      <div role="group" aria-labelledby="stage-label" className="sh-chips">
        {STAGES.map((s) => (
          <button key={s} type="button" className="st-opt min-w-24! px-4!" aria-pressed={s === now} onClick={() => void move(s)}>
            {STAGE_NAMES[s]}
          </button>
        ))}
      </div>
      {failed && (
        <p role="alert" className="po-err">
          {failed}
        </p>
      )}
    </div>
  );
}
