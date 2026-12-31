import { lazy, Suspense, useState } from "react";
import { Flag } from "lucide-react";
import { Button } from "./ui/button";

const ReportForm = lazy(() => import("./ReportForm"));

export function ReportIssue({
  ruleId,
  kind = "correction",
}: {
  ruleId: string;
  kind?: "correction" | "insurer-request";
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="no-print">
      <Button size="sm" variant="ghost" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Flag />
        {kind === "insurer-request" ? "My insurer isn’t listed" : "Report an issue"}
      </Button>
      {open && (
        <Suspense fallback={<p className="mt-3 text-sm text-muted-foreground">Loading…</p>}>
          <ReportForm ruleId={ruleId} kind={kind} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}
