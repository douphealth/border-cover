import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "./ui/button";
import { RULE_VERSION } from "@/lib/evidence";
import { sendReport } from "@/lib/send-report";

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
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [problem, setProblem] = useState("");
  const request = kind === "insurer-request";
  return (
    <form
      className="mt-3 space-y-3 border-t pt-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const website = new FormData(e.currentTarget).get("website");
        setState("sending");
        setProblem("");
        const error = await sendReport({ kind, ruleId, version: RULE_VERSION, message, website });
        setProblem(error ?? "");
        setState(error ? "idle" : "sent");
      }}
    >
      <div className="sr-only" aria-hidden="true">
        <input name="website" tabIndex={-1} autoComplete="off" placeholder="Leave this empty" />
      </div>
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
        Do not include policy numbers or personal information. Reports are private: only the people
        who run this site can read them.
      </p>
      <Button disabled={state !== "idle"} type="submit">
        {state === "sending" ? "Sending…" : "Send report"}
      </Button>
      <p role="status" className="text-sm">
        {state === "sent"
          ? "Report received. Editorial review is pending; no response time is promised."
          : problem}
      </p>
    </form>
  );
}
