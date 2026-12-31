import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { X } from "lucide-react";
import { Button } from "./ui/button";
import { RULE_VERSION } from "@/lib/evidence";
import { submitCorrection } from "@/lib/review.functions";

/** The form itself. Loaded only when somebody opens it (see ReportIssue). */
export default function ReportForm({
  ruleId,
  kind,
  onClose,
}: {
  ruleId: string;
  kind: "correction" | "insurer-request";
  onClose: () => void;
}) {
  const [message, setMessage] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const send = useServerFn(submitCorrection);
  const request = kind === "insurer-request";
  return (
    <form
      className="mt-3 space-y-3 border-t pt-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("sending");
        try {
          const result = await send({
            data: { ruleId, version: RULE_VERSION, message, website: "", kind },
          });
          setState(result.ok ? "sent" : "error");
        } catch {
          setState("error");
        }
      }}
    >
      <div className="flex items-center justify-between">
        <label htmlFor={`issue-${ruleId}`} className="text-sm font-semibold">
          {request ? "Insurer, product and home market" : "What needs correcting?"}
        </label>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label="Close issue report"
          onClick={onClose}
        >
          <X />
        </Button>
      </div>
      <textarea
        id={`issue-${ruleId}`}
        required
        minLength={10}
        maxLength={2000}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        className="min-h-24 w-full rounded-md border bg-background p-3 text-sm"
      />
      <p className="text-xs text-muted-foreground">
        Do not include policy numbers or personal information. Reports are private to authorized
        reviewers.
      </p>
      <Button disabled={state === "sending" || state === "sent"} type="submit">
        {state === "sending" ? "Sending…" : "Send report"}
      </Button>
      <p role="status" className="text-sm">
        {state === "sent"
          ? "Report received. Editorial review is pending; no response time is promised."
          : state === "error"
            ? "The report could not be sent. Your text is still here, so please try again."
            : ""}
      </p>
    </form>
  );
}
