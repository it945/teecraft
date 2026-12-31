import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductView } from "@/components/pages/product-view";
import { db } from "@/db";
import { printById } from "@/lib/design/prints";
import { CUT_IDS, type CutId } from "@/lib/design/types";

async function find(id: string) {
  const print = printById(id);
  if (print) return { name: print.name, cut: print.cut, printId: print.id };
  if (!(CUT_IDS as readonly string[]).includes(id)) return null;
  const product = (await db().getCatalog()).products.find((p) => p.id === id);
  return product ? { name: product.name, cut: id as CutId, printId: null } : null;
}

export async function generateMetadata(props: PageProps<"/shop/[id]">): Promise<Metadata> {
  const found = await find((await props.params).id);
  if (!found) return {};
  return { title: found.name, description: `${found.name} from TeeCraft. Choose a size, see the price, delivery, returns and stock, and add your own design.` };
}

export default async function ProductPage(props: PageProps<"/shop/[id]">) {
  const found = await find((await props.params).id);
  if (!found) notFound();
  return (
    <main id="page">
      <ProductView key={found.printId ?? found.cut} cut={found.cut} printId={found.printId} />
    </main>
  );
}
