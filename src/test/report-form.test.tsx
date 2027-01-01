import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ReportForm from "@/components/ReportForm";

const TEXT = "The Churchill day limit has changed.";
const server = vi.fn<typeof fetch>();

function send() {
  vi.stubGlobal("fetch", server);
  render(<ReportForm ruleId="uk/aa/silver/fr" kind="correction" onClose={() => {}} />);
  fireEvent.change(screen.getByLabelText("What needs correcting?"), { target: { value: TEXT } });
  fireEvent.click(screen.getByRole("button", { name: "Send report" }));
}
const box = () => screen.getByLabelText<HTMLTextAreaElement>("What needs correcting?");
const button = () => screen.getByRole<HTMLButtonElement>("button", { name: "Send report" });

afterEach(() => {
  vi.unstubAllGlobals();
  server.mockReset();
});

describe("Report form", () => {
  it("says that a report was received only when the server confirms it", async () => {
    server.mockResolvedValue(Response.json({ ok: true }, { status: 201 }));
    send();
    await waitFor(() => expect(screen.getByRole("status").textContent).toMatch(/^Report received/));
    expect(button().disabled).toBe(true);
    expect(JSON.parse(String(server.mock.calls[0]?.[1]?.body))).toMatchObject({
      kind: "correction",
      ruleId: "uk/aa/silver/fr",
      page: "/",
      message: TEXT,
      website: "",
    });
  });

  it("shows the reason and keeps the text when it was not delivered", async () => {
    server.mockResolvedValue(
      Response.json({ error: "Please try again tomorrow." }, { status: 429 }),
    );
    send();
    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toBe("Please try again tomorrow."),
    );
    expect(box().value).toBe(TEXT);
    expect(button().disabled).toBe(false);
  });

  it("does not take a page of HTML or a lost connection for a success", async () => {
    server.mockResolvedValue(new Response("<html></html>", { status: 200 }));
    send();
    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toMatch(/could not confirm/),
    );
    server.mockRejectedValue(new TypeError("offline"));
    fireEvent.click(button());
    await waitFor(() => expect(server).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toMatch(/could not confirm/),
    );
    expect(box().value).toBe(TEXT);
  });
});
