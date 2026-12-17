import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { ButtonLink } from "@/components/button-link";
import { ProductGrid } from "@/components/product-grid";
import { listProducts } from "@/lib/catalog";
import { JsonLd } from "@/components/json-ld";
import { CONTACT_EMAIL } from "@/components/policy";
import { INSTAGRAM_URL } from "@/components/site-footer";
import { absolute, DESCRIPTION, ORIGIN, pageMetadata, SITE_NAME } from "@/lib/seo";

const values = [
  { n: "01", name: "Quality", text: "Cut, sewn and finished with care, so every piece holds its shape and its colour." },
  { n: "02", name: "Culture", text: "Ankara and Yoruba tradition, reimagined for the way you live and dress today." },
  { n: "03", name: "Confidence", text: "Made to be worn proudly. You walk in, and the room knows who arrived." },
];

export const metadata = pageMetadata({ description: DESCRIPTION, path: "/" });

const organization = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "OnlineStore",
      "@id": `${ORIGIN}/#organization`,
      name: SITE_NAME,
      url: ORIGIN,
      logo: absolute("/brand/icon-512.png"),
      description: DESCRIPTION,
      email: CONTACT_EMAIL,
      sameAs: [INSTAGRAM_URL],
      founder: { "@type": "Person", name: "Anuoluwapo Olufemi" },
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: ["US", "NG", "GB"],
        returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: 14,
        returnMethod: "https://schema.org/ReturnByMail",
        returnFees: "https://schema.org/ReturnFeesCustomerResponsibility",
        merchantReturnLink: absolute("/returns"),
      },
    },
    { "@type": "WebSite", name: SITE_NAME, url: ORIGIN, publisher: { "@id": `${ORIGIN}/#organization` } },
  ],
};

export default async function Home() {
  await connection(); // read the catalog per request
  const featured = await listProducts({ limit: 3 });

  return (
    <main>
      <JsonLd data={organization} />
      {/* Hero: pattern and gold glow behind the type, the founder's studio portrait fading in from the right. */}
      <section className="relative isolate overflow-hidden border-b border-white/10">
        <div aria-hidden="true" className="ankara absolute inset-0 -z-20" />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(70%_90%_at_85%_45%,rgba(201,162,75,0.32),transparent_70%),linear-gradient(to_right,var(--background)_38%,transparent_90%)]"
        />
        <div className="relative mx-auto w-full max-w-6xl md:min-h-[min(46rem,calc(100svh-5rem))]">
          <div className="relative z-10 flex flex-col justify-center gap-7 px-6 py-16 md:min-h-[min(46rem,calc(100svh-5rem))] md:w-[58%] md:py-24">
            <p className="text-xs tracking-[0.45em] text-gold uppercase">Quality &middot; Culture &middot; Confidence</p>
            <h1 className="font-serif text-6xl leading-[0.95] font-light text-foreground sm:text-7xl lg:text-8xl">
              Modern Ankara, for every <span className="text-gold-soft italic">queen.</span>
            </h1>
            <p className="max-w-md text-lg leading-relaxed text-foreground/75">
              Ready-to-wear pieces that carry our culture with confidence. Proudly African, made to be lived in.
            </p>
            <div className="mt-2 flex flex-wrap gap-4">
              <ButtonLink href="/shop">Shop the collection</ButtonLink>
              <ButtonLink href="/about" variant="outline">Meet the founder</ButtonLink>
            </div>
          </div>

          {/* On wide screens the photo is pinned to the right edge of the screen, not the content column. */}
          <div className="group relative min-h-[30rem] md:absolute md:inset-y-0 md:right-[calc(50%-50vw)] md:min-h-0 md:w-[min(52vw,46rem)]">
            <Image
              src="/brand/founder/founder-studio.webp"
              alt="Anuoluwapo Olufemi, founder of Anu Couture, in a white sculpted dress against a warm gold backdrop"
              fill
              priority
              sizes="(min-width: 768px) 46vw, 100vw"
              className="object-cover object-top [mask-image:linear-gradient(to_top,transparent_0%,black_18%),linear-gradient(to_right,transparent_0%,black_30%)] [mask-composite:intersect] transition-transform duration-1000 ease-out group-hover:scale-[1.03] motion-reduce:transform-none"
            />
          </div>
        </div>
      </section>

      {/* A chunky gold band. */}
      <div className="bg-gold py-5 text-center font-serif text-xl tracking-[0.35em] text-background uppercase sm:text-3xl">
        Quality <span aria-hidden="true">&#10022;</span> Culture <span aria-hidden="true">&#10022;</span> Confidence
      </div>

      <section className="mx-auto mt-24 w-full max-w-6xl px-6">
        <div className="mb-10 flex items-end justify-between">
          <h2 className="font-serif text-4xl text-foreground sm:text-5xl">New in</h2>
          <Link href="/shop" className="link-underline text-sm text-gold hover:text-gold-soft">
            View all &rarr;
          </Link>
        </div>
        <ProductGrid products={featured} />
      </section>

      <section className="mx-auto mt-28 grid w-full max-w-6xl gap-6 px-6 sm:grid-cols-3">
        {values.map((v) => (
          <div
            key={v.name}
            className="group border border-white/10 p-8 transition duration-300 hover:-translate-y-1 hover:border-gold hover:bg-surface motion-reduce:transform-none"
          >
            <p className="font-serif text-sm tracking-[0.3em] text-gold">{v.n}</p>
            <h3 className="mt-4 font-serif text-3xl text-gold-soft">{v.name}</h3>
            <p className="mt-3 text-sm leading-relaxed text-muted transition-colors group-hover:text-foreground/80">{v.text}</p>
          </div>
        ))}
      </section>

      {/* Founder teaser */}
      <section className="mx-auto mt-28 grid w-full max-w-6xl items-center gap-10 px-6 md:grid-cols-2 md:gap-16">
        <Link href="/about" className="group relative block aspect-[4/5] overflow-hidden bg-surface" aria-label="Meet the founder">
          <Image
            src="/brand/founder/founder-portrait.webp"
            alt="Anuoluwapo Olufemi in a white and silver outfit"
            fill
            sizes="(min-width: 768px) 45vw, 100vw"
            className="object-cover object-top transition-transform duration-1000 ease-out group-hover:scale-105 motion-reduce:transform-none"
          />
        </Link>
        <div>
          <p className="text-xs tracking-[0.4em] text-gold uppercase">The founder</p>
          <h2 className="mt-3 font-serif text-4xl leading-tight font-light text-foreground sm:text-6xl">
            Anuoluwapo Olufemi
          </h2>
          <p className="mt-5 max-w-md leading-relaxed text-foreground/75">
            Marketer, communicator and creative mind, now working hard to make Anu Couture shine.
          </p>
          <ButtonLink href="/about" variant="outline" className="mt-8">Read her story</ButtonLink>
        </div>
      </section>
    </main>
  );
}
