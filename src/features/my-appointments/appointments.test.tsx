import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TestProviders } from "@/test/providers";
import { AppointmentsList } from "./index";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function stubApi(initial: unknown[]) {
  let appointments = initial;
  const cancelled: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === "/api/appointments/mine") return json({ timezone: "Asia/Beirut", appointments });
      const m = url.match(/^\/api\/appointments\/(\d+)\/cancel$/);
      if (m && init?.method === "POST") {
        cancelled.push(url);
        appointments = appointments.map((a) => ((a as { id: number }).id === Number(m[1]) ? { ...(a as object), status: "cancelled" } : a));
        return json({ id: Number(m[1]), status: "cancelled" });
      }
      return json({ error: "Not found" }, 404);
    }),
  );
  return cancelled;
}

const upcoming = {
  id: 7,
  startsAt: "2030-01-07T08:00:00.000Z",
  endsAt: "2030-01-07T08:30:00.000Z",
  status: "confirmed",
  serviceName: "Classic Cut",
  price: 25,
  barberName: "Karim",
};
const past = { ...upcoming, id: 3, startsAt: "2020-01-06T08:00:00.000Z", endsAt: "2020-01-06T08:30:00.000Z", status: "completed", serviceName: "Beard Trim" };

const renderList = () =>
  render(
    <TestProviders>
      <AppointmentsList />
    </TestProviders>,
  );

describe("AppointmentsList", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("splits upcoming from past, and cancelling takes two clicks and moves it to Past & Cancelled", async () => {
    const cancelled = stubApi([upcoming, past]);
    const u = userEvent.setup();
    renderList();

    const upcomingSection = (await screen.findByRole("heading", { name: "Upcoming" })).closest("section")!;
    expect(within(upcomingSection).getByText("Classic Cut")).toBeInTheDocument();
    const historySection = screen.getByRole("heading", { name: /Past/ }).closest("section")!;
    expect(within(historySection).getByText("Beard Trim")).toBeInTheDocument();
    // Past appointments offer no cancel button
    expect(within(historySection).queryByRole("button")).not.toBeInTheDocument();

    // First click only asks; "Keep It" backs out without calling the server
    await u.click(screen.getByRole("button", { name: "Cancel Appointment" }));
    expect(screen.getByText("Cancel this appointment?")).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Keep It" }));
    expect(screen.getByRole("button", { name: "Cancel Appointment" })).toBeInTheDocument();
    expect(cancelled).toHaveLength(0);

    // Second, deliberate click cancels
    await u.click(screen.getByRole("button", { name: "Cancel Appointment" }));
    await u.click(screen.getByRole("button", { name: "Yes, Cancel It" }));
    expect(cancelled).toEqual(["/api/appointments/7/cancel"]);

    const moved = (await screen.findByRole("heading", { name: /Past/ })).closest("section")!;
    expect(await within(moved).findByText("Cancelled")).toBeInTheDocument();
    expect(within(moved).getByText("Classic Cut")).toBeInTheDocument();
  });

  it("invites the customer to book when there is nothing yet", async () => {
    stubApi([]);
    renderList();
    expect(await screen.findByText("You have no appointments yet.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Book Your First Visit" })).toHaveAttribute("href", "/book");
  });
});
