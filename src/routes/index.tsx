import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUpRight, BookOpen, Compass, MapPin, Route as RouteIcon } from "lucide-react";
import { Checker } from "@/components/Checker";
import { seo } from "@/components/Shell";
import { Button } from "@/components/ui/button";
import { countries, covers, flag, guideDocs, insurers, type CoverPage } from "@/lib/atlas";
import rivieraDrive from "@/assets/riviera-drive.jpg";
import avif768 from "@/assets/riviera-drive-768.avif";
import avif1280 from "@/assets/riviera-drive-1280.avif";
import avif1920 from "@/assets/riviera-drive-1920.avif";
import webp768 from "@/assets/riviera-drive-768.webp";
import webp1280 from "@/assets/riviera-drive-1280.webp";
import webp1920 from "@/assets/riviera-drive-1920.webp";


export const Route = createFileRoute("/")({
  head: () => ({ meta: [...seo("Is your car insured abroad? Check by insurer and country | BorderCover Atlas", "Choose your insurer, plan, countries and days. See what the insurer publishes for driving your own car abroad, how many days you have, and the original text.")] }),
  component: Index,
});
// On a phone the photo sits behind a dark shade, so the 1280-pixel file is enough even for sharp screens.
const HERO_SIZES = "(max-width: 719px) 420px, 100vw";
const GUIDES = Object.entries(guideDocs);
// Cover pages grouped by destination, biggest group first.
const BY_DEST = Object.entries(
  covers.reduce<Record<string, CoverPage[]>>((acc, c) => { (acc[c.dest] ??= []).push(c); return acc; }, {}),
).sort((a, b) => b[1].length - a[1].length);
const insurerName = (c: CoverPage) => insurers.find((i) => i.id === c.insurer && i.market === c.market)?.name ?? c.insurer;

function Index() {
  return <div className="home-page">
    <section className="drive-hero relative isolate overflow-hidden">
      <picture>
        <source type="image/avif" srcSet={`${avif768} 768w, ${avif1280} 1280w, ${avif1920} 1920w`} sizes={HERO_SIZES} />
        <source type="image/webp" srcSet={`${webp768} 768w, ${webp1280} 1280w, ${webp1920} 1920w`} sizes={HERO_SIZES} />
        <img src={rivieraDrive} alt="A silver car on a winding Mediterranean coastal road" width={1920} height={1024} fetchPriority="high" className="drive-hero-image absolute inset-0 h-full w-full object-cover" />
      </picture>
      <div className="drive-hero-shade absolute inset-0" />
      <div className="relative mx-auto flex h-full max-w-7xl items-center px-5 sm:px-8">
        <div className="hero-copy max-w-xl py-10">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-hero-muted"><Compass className="h-4 w-4" />Independent drive-abroad research</p>
          <h1 className="hero-title mt-5 text-5xl leading-[1.04] sm:text-6xl">BorderCover <span className="block italic text-hero-accent">Atlas</span></h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-hero-muted">The open road. The finer print.<br />Published car insurance terms, country by country.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild size="lg" className="hero-primary h-11 px-5"><a href="#check">Check your journey <ArrowDown className="hero-arrow" /></a></Button>
            <Button asChild variant="ghost" size="lg" className="hero-secondary h-11 px-4"><Link to="/atlas">Explore the atlas <ArrowUpRight /></Link></Button>
          </div>
        </div>
        <div className="hero-roadmark absolute bottom-7 right-8 hidden items-center gap-3 text-xs text-hero-foreground md:flex" aria-hidden="true"><span className="roadmark-line" /><MapPin className="h-4 w-4" /><span className="font-mono">Beyond the border</span></div>
      </div>
    </section>
    <div className="research-ribbon border-b bg-card">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4 text-xs sm:px-8">
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-muted-foreground"><span className="flex items-center gap-2"><BookOpen className="h-4 w-4 text-primary" />Published terms, not promises</span><span className="flex items-center gap-2"><RouteIcon className="h-4 w-4 text-primary" />Your policy has the final word</span></div>
        <Link to="/methodology" className="group inline-flex items-center gap-2 font-semibold text-primary">Our evidence standard <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></Link>
      </div>
    </div>
    <section id="check" className="home-checker mx-auto max-w-7xl px-5 pb-6 pt-8 sm:px-8 sm:pt-10">
      <div className="checker-heading mb-7 flex flex-wrap items-end justify-between gap-3 border-b pb-5"><div><p className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-primary">Your next journey</p><h2 className="text-2xl font-semibold">A little research. A clearer road ahead.</h2></div><span className="flex items-center gap-2 text-xs text-muted-foreground"><span className="research-dot h-1.5 w-1.5 rounded-full bg-primary" />Personal cover is not confirmed</span></div>
      <Checker />
    </section>
    <section className="mx-auto max-w-7xl px-5 pt-14 sm:px-8">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-3 border-b pb-5">
        <div><p className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-primary">Plain-English guides</p><h2 className="text-2xl font-semibold">Know the rules before the border.</h2></div>
        <Link to="/guides" className="group inline-flex items-center gap-2 text-sm font-semibold text-primary">All {GUIDES.length} guides <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></Link>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {GUIDES.map(([slug, g], i) => (
          <Link key={slug} to="/guides/$slug" params={{ slug }} className="group flex min-h-44 flex-col justify-between rounded-2xl glass p-6 transition hover:-translate-y-1 hover:border-primary/50">
            <span className="flex items-center justify-between"><span className="font-mono text-xs text-primary">{String(i + 1).padStart(2, "0")}</span><ArrowUpRight className="h-4 w-4 text-primary transition group-hover:rotate-45" aria-hidden="true" /></span>
            <span className="mt-6 block"><span className="block font-display text-xl leading-snug">{g.title.replace(/\.$/, "")}</span><span className="mt-2 line-clamp-2 text-sm text-muted-foreground">{g.description}</span></span>
          </Link>
        ))}
      </div>
    </section>
    <section className="mx-auto max-w-7xl px-5 pt-14 sm:px-8">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-3 border-b pb-5">
        <div><p className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-primary">{covers.length} research pages</p><h2 className="text-2xl font-semibold">Your insurer. Your destination.</h2></div>
        <Link to="/cover" className="group inline-flex items-center gap-2 text-sm font-semibold text-primary">Browse every pairing <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></Link>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {BY_DEST.map(([dest, list]) => (
          <div key={dest} className="rounded-2xl glass p-6">
            <div className="flex items-center justify-between gap-3"><h3 className="font-display text-xl">{countries[dest]?.name ?? dest.toUpperCase()}</h3><span className="text-2xl" aria-hidden="true">{flag(dest)}</span></div>
            <p className="mt-1 text-xs text-muted-foreground">{list.length} insurer {list.length === 1 ? "page" : "pages"}, each linked to the published wording</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {list.map((c) => (
                <li key={c.slug}><Link to="/cover/$slug" params={{ slug: c.slug }} className="touch-row inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium text-muted-foreground transition hover:border-primary hover:text-primary">{insurerName(c)}<span className="font-mono text-[10px] uppercase opacity-60">{c.market}</span></Link></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
    <section className="mx-auto mt-14 flex max-w-7xl flex-wrap items-center justify-between gap-4 border-t px-5 py-8 sm:px-8"><p className="text-sm text-muted-foreground">Good decisions start with the original wording.</p><Link to="/sources" className="group inline-flex items-center gap-2 text-sm font-semibold text-primary">Inspect research scope and evidence <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></Link></section>
  </div>;
}