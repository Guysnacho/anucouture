import Image from "next/image";
import { ButtonLink } from "@/components/button-link";
import { INSTAGRAM_URL } from "@/components/site-footer";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "About Anuoluwapo Olufemi, founder",
  description:
    "Meet Anuoluwapo Olufemi, the Lagos-born founder of Anu Couture, and the story behind its ready-to-wear modern Ankara.",
  path: "/about",
});

interface Chapter {
  n: string;
  title: string;
  lead: string;
  body: string;
  image?: { src: string; alt: string; width: number; height: number };
}

const chapters: Chapter[] = [
  {
    n: "01",
    title: "Born in Lagos",
    lead: "It started at the market, by her mother’s side.",
    body: "Anu was born in Lagos, Nigeria, where she played around her mum while her mum sold goods at the marketplace.",
  },
  {
    n: "02",
    title: "Learning from the best",
    lead: "Columbus, and a tailoring business that thrived.",
    body: "After coming to the States, Anu watched her mum start and manage a thriving tailoring business in Columbus. She watched and learned from the best, and now it shows.",
  },
  {
    n: "03",
    title: "A communicator at heart",
    lead: "Marketing and mass communication, studied through every level of schooling.",
    body: "Alongside the craft came a gift for telling a story, and she followed it all the way through her studies.",
    image: {
      src: "/brand/founder/founder-graduation.webp",
      alt: "Anuoluwapo Olufemi wearing an orchid lei on graduation day, reading a letter",
      width: 1600,
      height: 1066,
    },
  },
  {
    n: "04",
    title: "On the runway",
    lead: "Fashion shows in Ohio, where the love of fashion took the stage.",
    body: "What she had grown up around now had an audience.",
  },
  {
    n: "05",
    title: "Houston: interviews and red carpets",
    lead: "A move to Houston brought interviews and red carpet moments.",
    body: "Her training in communication found a stage of its own.",
  },
  {
    n: "06",
    title: "Back to fashion",
    lead: "Studying Nigerian fashion, past and present.",
    body: "After studying both the historical and the latest trends of Nigerian fashion, her focus returned to design.",
    image: {
      src: "/brand/founder/founder-park.webp",
      alt: "Anuoluwapo Olufemi in a white top and gold hoop earring, looking over her shoulder in a park",
      width: 1600,
      height: 981,
    },
  },
  {
    n: "07",
    title: "Anu Couture today",
    lead: "Every day, working hard to make Anu Couture shine.",
    body: "Modern Ankara, ready to wear, carrying Lagos, Columbus and everything learned in between.",
    image: {
      src: "/brand/founder/founder-portrait.webp",
      alt: "Anuoluwapo Olufemi in a white and silver outfit",
      width: 1100,
      height: 1650,
    },
  },
];

export default function AboutPage() {
  return (
    <main>
      {/* Intro */}
      <section className="relative isolate overflow-hidden border-b border-white/10">
        <div aria-hidden="true" className="ankara absolute inset-0 -z-20" />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(60%_80%_at_20%_50%,rgba(201,162,75,0.28),transparent_70%)]"
        />
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-6 py-14 md:grid-cols-[0.8fr_1.2fr] md:gap-16 md:py-20">
          <div className="group relative aspect-[4/5] w-full max-w-md overflow-hidden bg-surface md:max-w-none">
            <Image
              src="/brand/founder/founder-studio.webp"
              alt="Anuoluwapo Olufemi, founder of Anu Couture, in a white sculpted dress against a warm gold backdrop"
              fill
              priority
              sizes="(min-width: 768px) 38vw, 100vw"
              className="object-cover transition-transform duration-1000 ease-out group-hover:scale-105 motion-reduce:transform-none"
            />
          </div>
          <div>
            <p className="text-xs tracking-[0.45em] text-gold uppercase">The founder</p>
            <h1 className="mt-4 font-serif text-6xl leading-[0.95] font-light text-foreground sm:text-7xl lg:text-8xl">
              Anuoluwapo <span className="text-gold-soft italic">Olufemi</span>
            </h1>
            <p className="mt-6 max-w-xl text-xl leading-relaxed text-foreground/80">
              A powerhouse and a creative genius, building Anu Couture on Quality, Culture and Confidence.
            </p>
            <p className="mt-5 max-w-xl leading-relaxed text-muted">
              Born in Lagos and shaped by her mother’s tailoring business in Columbus, Anu designs ready-to-wear
              modern Ankara for every queen.
            </p>
          </div>
        </div>
      </section>

      {/* Her story */}
      <div className="mx-auto w-full max-w-6xl space-y-24 px-6 py-24">
        {chapters.map((chapter, i) => (
          <section
            key={chapter.n}
            className={`grid items-center gap-10 md:gap-16 ${chapter.image ? "md:grid-cols-2" : "md:max-w-3xl"}`}
          >
            {chapter.image && (
              <div
                className={`group relative overflow-hidden bg-surface ${i % 2 === 1 ? "md:order-2" : ""}`}
                style={{ aspectRatio: `${chapter.image.width} / ${chapter.image.height}` }}
              >
                <Image
                  src={chapter.image.src}
                  alt={chapter.image.alt}
                  fill
                  sizes="(min-width: 768px) 45vw, 100vw"
                  className="object-cover transition-transform duration-1000 ease-out group-hover:scale-105 motion-reduce:transform-none"
                />
              </div>
            )}
            <div>
              <p className="font-serif text-sm tracking-[0.3em] text-gold">{chapter.n}</p>
              <h2 className="mt-3 font-serif text-4xl leading-tight text-gold-soft sm:text-5xl">{chapter.title}</h2>
              <p className="mt-4 text-lg leading-relaxed text-foreground/85">{chapter.lead}</p>
              <p className="mt-4 leading-relaxed text-muted">{chapter.body}</p>
            </div>
          </section>
        ))}
      </div>

      {/* Close */}
      <section className="bg-gold px-6 py-16 text-center text-background">
        <h2 className="font-serif text-4xl font-light sm:text-6xl">Wear the story.</h2>
        <p className="mx-auto mt-3 max-w-md text-background/80">Modern Ankara, made with pride for every queen.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <ButtonLink
            href="/shop"
            className="!bg-background !text-gold-soft hover:!bg-surface hover:!shadow-[0_12px_32px_-12px_rgba(0,0,0,0.6)]"
          >
            Shop the collection
          </ButtonLink>
          <ButtonLink
            href={INSTAGRAM_URL}
            external
            variant="outline"
            className="!border-background/60 !text-background hover:!bg-background hover:!text-gold-soft"
          >
            Follow on Instagram
          </ButtonLink>
        </div>
      </section>
    </main>
  );
}
