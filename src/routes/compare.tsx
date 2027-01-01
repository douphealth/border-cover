import { createFileRoute, Link } from "@tanstack/react-router";
import { CoverTable } from "@/components/CoverTable";
import { PageHead, seo } from "@/components/Shell";
import { data, insurersFor } from "@/lib/atlas";

const named = (market: string) =>
  insurersFor(market).filter((i) => !i.id.startsWith("other-")).length;

export const Route = createFileRoute("/compare")({
  head: () => ({
    meta: seo(
      "How many days does UK car insurance cover in Europe? Compared",
      `Days of European cover for ${named("uk")} UK and ${named("ie")} Irish car insurers, plan by plan: per year or per trip, full cover or legal minimum, with a link to each source.`,
    ),
  }),
  component: ComparePage,
});

function ComparePage() {
  return (
    <>
      <PageHead
        kicker="Compare"
        title="Days of European cover, insurer by insurer."
        intro="How long your own car stays covered abroad at the same level as at home, by each insurer’s published text. In the order of the alphabet, not a ranking."
      />
      <div className="mx-auto max-w-5xl space-y-12 px-5">
        <section className="grid gap-4 text-sm leading-relaxed md:grid-cols-3">
          <div className="border-l-2 border-primary pl-4">
            <h2 className="font-sans text-sm font-semibold">Days “a year”</h2>
            <p className="mt-1 text-muted-foreground">
              All trips in one policy year share these days. Two trips of 20 days use up 40.
            </p>
          </div>
          <div className="border-l-2 border-primary pl-4">
            <h2 className="font-sans text-sm font-semibold">Days “a trip”</h2>
            <p className="mt-1 text-muted-foreground">
              The longest single journey. The day you leave and the day you return both count.
            </p>
          </div>
          <div className="border-l-2 border-primary pl-4">
            <h2 className="font-sans text-sm font-semibold">“Legal minimum only”</h2>
            <p className="mt-1 text-muted-foreground">
              Damage to others is covered. Damage to and theft of your own car are not.
            </p>
          </div>
        </section>
        <section>
          <h2 className="mb-4 text-2xl">Cars insured in the United Kingdom</h2>
          <CoverTable
            market="uk"
            dest="fr"
            caption={
              <>
                France as the example for the EU. The Republic of Ireland has its own column,
                because several insurers treat it as home. Research of{" "}
                <span className="whitespace-nowrap">{data.checkedOn}.</span>
              </>
            }
          />
          <p className="mt-3 text-sm text-muted-foreground">
            Country lists differ. Switzerland, Norway or Serbia can be covered by one insurer and
            missing from another. Check your exact countries in the{" "}
            <Link to="/" hash="check" className="text-primary underline underline-offset-4">
              checker
            </Link>
            .
          </p>
        </section>
        <section>
          <h2 className="mb-4 text-2xl">Cars insured in Ireland</h2>
          <CoverTable
            market="ie"
            dest="fr"
            caption={
              <>
                France as the example for the EU. Trips to the United Kingdom are not counted in
                these days. Research of <span className="whitespace-nowrap">{data.checkedOn}.</span>
              </>
            }
          />
        </section>
        <section className="max-w-3xl">
          <h2 className="text-2xl">Before you choose by the number of days</h2>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-muted-foreground">
            <li className="border-l-2 border-primary/50 pl-4">
              A long limit helps only if the level is right. 180 days of “legal minimum” do not
              repair your car.
            </li>
            <li className="border-l-2 border-primary/50 pl-4">
              The table shows text that insurers publish today. Your policy can be from an older
              edition with other days.
            </li>
            <li className="border-l-2 border-primary/50 pl-4">
              An insurer that is missing here has not been researched yet. That says nothing about
              its cover.
            </li>
          </ul>
          <p className="mt-5 text-sm">
            <Link
              to="/guides/$slug"
              params={{ slug: "uk-car-insurance-in-spain" }}
              className="inline-block py-1 font-semibold text-primary underline underline-offset-4"
            >
              Planning a winter in Spain? Count the days first
            </Link>
          </p>
        </section>
      </div>
    </>
  );
}
