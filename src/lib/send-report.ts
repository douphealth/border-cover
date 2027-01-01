/** Sends a message to our own server. Gives back null when it has arrived, otherwise the text for the visitor. */
export async function sendReport(report: Record<string, unknown>): Promise<string | null> {
  try {
    const answer = await fetch("/api/public/report", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...report, page: window.location.pathname }),
    });
    const { ok, error } = (await answer.json()) as { ok?: boolean; error?: string };
    if (answer.ok && ok) return null;
    if (error) return error;
  } catch {
    // No connection, or an answer that is not ours: the same text for both.
  }
  return "We could not confirm that your message arrived. Your text is still here, so please try again later.";
}
