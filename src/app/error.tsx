"use client";

export default function PageError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="hm-w pt-20 pb-32">
      <h1 className="hm-h2">This page did not load</h1>
      <p className="hm-p">Something went wrong on our side. Your shirt and your cart are still here.</p>
      <button type="button" className="hm-line mt-8" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
