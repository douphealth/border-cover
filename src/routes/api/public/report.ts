import { createFileRoute } from "@tanstack/react-router";
import { receiveReport } from "@/lib/inbox.server";
import { reportSchema } from "@/lib/report-schema";

export const Route = createFileRoute("/api/public/report")({
  server: {
    handlers: {
      POST: ({ request }) => receiveReport(request, reportSchema),
      ANY: () => new Response(null, { status: 405, headers: { allow: "POST" } }),
    },
  },
});
