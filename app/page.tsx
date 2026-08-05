import Link from "next/link";
import Image from "next/image";
import { ArrowRight, MapPin, Truck, Undo2 } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import { getProducts } from "@/lib/data";

export default async function HomePage() {
  const products = await getProducts();
  const featured = products.filter((p) => p.isFeatured);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-stone-900/10 bg-[#1F3D2E]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-6 py-16 lg:grid-cols-2 lg:py-24">
          <div>
            <p className="mb-3 font-mono text-xs uppercase tracking-widest text-[#D6B98C]">
              Neighborhood supply since 1994
            </p>
            <h1 className="font-serif text-4xl font-semibold leading-tight text-white sm:text-5xl">
              Gear for the trail. Tools for the workbench. Everything in between.
            </h1>
            <p className="mt-4 max-w-md text-stone-200">
              Foothill Supply Co. stocks the outdoor, hardware, and home
              essentials our neighbors actually reach for &mdash; hand-picked,
              in stock, and ready for pickup on Foothill Road.
            </p>
            <Link
              href="/shop"
              className="mt-6 inline-flex items-center gap-2 rounded-sm bg-white px-5 py-3 text-sm font-semibold text-stone-900 transition hover:bg-[#D6B98C]"
            >
              Shop the floor <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="relative aspect-[4/3] overflow-hidden rounded-sm">
            <Image
              src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200"
              alt="Foothill Supply Co. storefront"
              fill
              priority
              className="object-cover"
            />
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-b border-stone-900/10 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-6 py-8 sm:grid-cols-3">
          <TrustItem icon={<MapPin className="h-5 w-5" />} title="Local pickup" copy="Ready in 2 hours, most days" />
          <TrustItem icon={<Truck className="h-5 w-5" />} title="Fast shipping" copy="Free over $75, everywhere in the US" />
          <TrustItem icon={<Undo2 className="h-5 w-5" />} title="Easy returns" copy="30 days, no questions asked" />
        </div>
      </section>

      {/* Featured products */}
      <section className="mx-auto max-w-7xl px-6 py-14">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="font-serif text-2xl font-semibold text-stone-900">
            Off the shelf this week
          </h2>
          <Link href="/shop" className="text-sm font-medium text-[#1F3D2E] hover:underline">
            View all
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 xl:grid-cols-4">
          {featured.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
}

function TrustItem({
  icon,
  title,
  copy,
}: {
  icon: React.ReactNode;
  title: string;
  copy: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="rounded-sm bg-[#F4F1EA] p-2 text-[#1F3D2E]">{icon}</span>
      <div>
        <p className="text-sm font-semibold text-stone-900">{title}</p>
        <p className="text-sm text-stone-500">{copy}</p>
      </div>
    </div>
  );
}
