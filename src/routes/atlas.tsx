import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AtlasMap } from "@/components/AtlasMap";
import { PageHead, seo } from "@/components/Shell";
import { flag, insurersFor, markets } from "@/lib/atlas";
import { tripHash } from "@/lib/scenario";

export const Route = createFileRoute("/atlas")({
  head: () => ({ meta: seo("Coverage Atlas — Interactive map | BorderCover Atlas", "Explore every destination on an interactive map, coloured by what your insurer and plan publish for driving abroad.") }),
  component: AtlasPage,
});

function AtlasPage() {
  const navigate = useNavigate();
  const [market, setMarket] = useState("uk");
  const list = insurersFor(market);
  const [insurer, setInsurer] = useState(list[0].id);
  const ins = list.find((i) => i.id === insurer) ?? list[0];
  const [tier, setTier] = useState(ins.tiers[0].id);
  const t = ins.tiers.find((x: any) => x.id === tier) ? tier : ins.tiers[0].id;
  const [days, setDays] = useState(14);
  const [used, setUsed] = useState<number | null>(0);
  return (
    <>
      <PageHead kicker="Interactive atlas" title="See your cover, country by country." intro="Published policy terms and unresolved conditions. Your policy documents determine personal cover." />
      <div className="mx-auto max-w-7xl space-y-5 px-5">
        <div className="flex flex-wrap items-center gap-3 rounded-2xl glass p-4">
          {markets.map((m) => (
            <Button variant="outline" key={m.id} aria-pressed={market === m.id} aria-label={m.name ?? m.id.toUpperCase()} onClick={() => { setMarket(m.id); const l = insurersFor(m.id); setInsurer(l[0].id); setTier(l[0].tiers[0].id); }} className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${market === m.id ? "border-primary bg-primary/15" : "text-muted-foreground"}`}>{flag(m.countryCode)} {m.id.toUpperCase()}</Button>
          ))}
          <select aria-label="Insurer" value={ins.id} onChange={(e) => setInsurer(e.target.value)} className="min-h-9 rounded-full border bg-input/40 px-4 py-1.5 text-sm">
            {list.map((i) => <option key={i.id} value={i.id} className="bg-popover">{i.name}</option>)}
          </select>
          <div className="flex flex-wrap gap-1">{ins.tiers.map((x: any) => <Button variant="outline" key={x.id} aria-pressed={t === x.id} onClick={() => setTier(x.id)} className={`h-auto min-h-9 whitespace-normal rounded-full px-3 py-1.5 text-left text-xs font-semibold ${t === x.id ? "bg-accent text-accent-foreground" : "text-muted-foreground"}`}>{x.name}</Button>)}</div>
          <label className="flex items-center gap-3 text-sm text-muted-foreground lg:ml-auto">Trip <input type="range" min={1} max={180} value={days} onChange={(e) => setDays(+e.target.value)} className="accent-[var(--primary)]" /><span className="w-14 font-mono text-foreground">{days} d</span></label>
        </div>
        <div className="flex flex-wrap items-center gap-3"><label className="text-sm">Days already used abroad<Input aria-label="Days already used abroad" type="number" min={0} max={180} value={used ?? ""} disabled={used === null} onChange={(e) => setUsed(Math.min(365, Math.max(0, Math.round(+e.target.value))))} /></label><label className="text-sm"><input type="checkbox" checked={used === null} onChange={(e) => setUsed(e.target.checked ? null : 0)} /> Previous usage unknown</label></div>
        <AtlasMap
          used={used}
          key={market}
          market={market}
          insurer={ins.id}
          tier={t}
          days={days}
          hint="Choose a country to open this trip in the checker."
          onPick={(code) =>
            void navigate({ to: "/", hash: tripHash(market, ins.id, t, [code], { days, used }) })
          }
        />
      </div>
    </>
  );
}
