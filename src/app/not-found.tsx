import Link from "next/link";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="page" className="hm-w pt-20 pb-32">
        <h1 className="hm-h2">This page is not here</h1>
        <p className="hm-p">The address may have a typing mistake, or the page has moved. Your shirt and your cart are still here.</p>
        <Link href="/" className="hm-line mt-8">
          Back to the shirt
        </Link>
      </main>
      <SiteFooter />
    </>
  );
}
