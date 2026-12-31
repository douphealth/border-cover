import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultScenario } from "@/lib/scenario";

vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<typeof import("@tanstack/react-router")>()),
  Link: ({ children }: { children: ReactNode }) => <a href="/">{children}</a>,
}));
vi.mock("@/components/ReportIssue", () => ({ ReportIssue: () => null }));

const { Checker } = await import("@/components/Checker");
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let box: HTMLElement;
const show = () => act(() => root.render(<Checker />));
const text = () => box.textContent ?? "";
const outcome = () => document.getElementById("research-outcome")?.textContent ?? "";
const field = (label: string) => {
  const found = [...box.querySelectorAll("label")].find((l) => l.textContent?.trim() === label);
  const input = found?.control ?? box.querySelector(`[aria-label="${label}"]`);
  if (!(input instanceof HTMLInputElement)) throw new Error(`No field ${label}`);
  return input;
};
const type = (label: string, value: string) =>
  act(() => {
    const input = field(label);
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
const leave = (label: string) =>
  act(() => void field(label).dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
const press = (match: (b: HTMLButtonElement) => boolean) =>
  act(() => [...box.querySelectorAll("button")].find(match)?.click());

describe("Checker", () => {
  beforeEach(() => {
    window.location.hash = "";
    Element.prototype.scrollIntoView = () => {};
    box = document.body.appendChild(document.createElement("div"));
    root = createRoot(box);
  });
  afterEach(() => {
    act(() => root.unmount());
    box.remove();
  });

  it("lets the visitor empty the number of days and type a new one", () => {
    show();
    type("Trip days", "");
    expect(field("Trip days").value).toBe("");
    expect(text()).toContain("The answer still uses 14");
    type("Trip days", "3");
    type("Trip days", "30");
    leave("Trip days");
    expect(field("Trip days").value).toBe("30");
    expect(outcome()).toContain("same cover as at home for up to 30 days");
    type("Trip days", "31");
    expect(outcome()).toContain("longer than the published limit");
  });
  it("keeps impossible numbers inside the limits", () => {
    show();
    type("Trip days", "4000");
    expect(text()).toContain("Whole days from 1 to 365");
    leave("Trip days");
    expect(field("Trip days").value).toBe("365");
    type("Trip days", "-5");
    leave("Trip days");
    expect(field("Trip days").value).toBe("1");
  });
  it("keeps the answer when only one date is entered, and says what is missing", () => {
    show();
    type("Departure date", "2027-07-01");
    expect(text()).toContain("Add the return date too");
    expect(outcome()).toContain("same cover as at home");
    type("Return date", "2027-08-15");
    expect(outcome()).toContain("longer than the published limit"); // 46 days
    expect(field("Trip days").value).toBe("46");
  });
  it("replaces the only country in one step", () => {
    show();
    press((b) => b.getAttribute("aria-label") === "Change France");
    type("Search countries", "spa");
    press((b) => b.textContent?.trim().endsWith("Spain") ?? false);
    expect(box.querySelector('[aria-label="Change Spain"]')).not.toBeNull();
    expect(box.querySelector('[aria-label="Change France"]')).toBeNull();
  });
  it("opens an older link with a clear warning", () => {
    const old = { ...defaultScenario, days: 21, releaseId: "atlas-rules-2.2" };
    window.location.hash = `trip=${encodeURIComponent(JSON.stringify(old))}`;
    show();
    expect(text()).toContain("made with earlier research (atlas-rules-2.2)");
    expect(field("Trip days").value).toBe("21");
  });
});
