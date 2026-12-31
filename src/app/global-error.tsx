"use client";

import "./globals.css";

/** Shown when even the frame of the site cannot load, for example while the database is away. */
export default function SiteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body>
        <main className="tc-root st-site hm-w pt-20 pb-32">
          <h1 className="hm-h1">The shop is resting</h1>
          <p className="hm-p">We could not open it just now. Your shirt and your cart are saved in this browser. Please try again in a minute.</p>
          <button type="button" className="hm-line mt-8" onClick={reset}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
