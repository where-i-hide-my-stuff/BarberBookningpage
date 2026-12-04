import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TestProviders } from "@/test/providers";
import { AdminDashboard } from "./index";

type Call = { method: string; url: string; body: Record<string, unknown> };

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const appt = (id: number, over: object = {}) => ({
  id,
  startsAt: "2030-01-07T08:00:00.000Z",
  endsAt: "2030-01-07T08:30:00.000Z",
  status: "confirmed",
  notes: null,
  serviceName: "Classic Cut",
  barberName: "Karim",
  customerName: "Rami Khoury",
  customerPhone: "+961 70 123456",
  hasAccount: true,
  ...over,
});

const services = [
  { id: 1, name: "Classic Cut", description: "Clean finish.", price: 25, durationMinutes: 30, isActive: true },
  { id: 2, name: "Beard Trim", description: null, price: 15, durationMinutes: 20, isActive: true },
];
const barbers = [
  { id: 1, name: "Karim", bio: "Fades.", isActive: true, serviceIds: [1], workingHours: [{ dayOfWeek: 1, start: "10:00", end: "18:00" }] },
];

/** A fake admin API that records every write. */
function stubApi(opts: { restoreFails?: boolean } = {}) {
  const calls: Call[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      if (method !== "GET") calls.push({ method, url, body });

      if (url.startsWith("/api/admin/appointments?"))
        return json({ timezone: "Asia/Beirut", appointments: [appt(1), appt(2, { status: "cancelled", customerName: "Walk In", customerPhone: "+961 71 555000", hasAccount: false })] });
      if (url.match(/\/api\/admin\/appointments\/(\d+)\/status/)) {
        const id = Number(url.match(/appointments\/(\d+)/)![1]);
        if (opts.restoreFails && body.status === "confirmed")
          return json({ error: "That time now overlaps another booking, so it can’t be restored." }, 409);
        return json({ id, status: body.status });
      }
      if (url === "/api/admin/services" && method === "GET") return json(services);
      if (url === "/api/admin/services" && method === "POST") return json({ id: 3, isActive: true, ...body }, 201);
      if (url.startsWith("/api/admin/services/") && method === "PATCH") return json({ ...services[0], ...body });
      if (url === "/api/admin/barbers" && method === "GET") return json(barbers);
      if (url.startsWith("/api/admin/barbers/") && method === "PATCH") return json({ ...barbers[0], ...body });
      return json({ error: "Not found" }, 404);
    }),
  );
  return calls;
}

const renderDashboard = () =>
  render(
    <TestProviders>
      <AdminDashboard />
    </TestProviders>,
  );

describe("AdminDashboard", () => {
  beforeEach(() => window.history.replaceState(null, "", "/admin"));
  afterEach(() => vi.unstubAllGlobals());

  it("shows the day's bookings with contact details and handles status changes", async () => {
    const calls = stubApi({ restoreFails: true });
    const user = userEvent.setup();
    renderDashboard();

    expect(await screen.findByText("Rami Khoury")).toBeInTheDocument();
    expect(screen.getByText("(Account)")).toBeInTheDocument();
    expect(screen.getByText("(Guest)")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "+961 70 123456" })).toHaveAttribute("href", "tel:+96170123456");
    expect(screen.getByText("1 active, 1 cancelled")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Mark Completed" }));
    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0]).toMatchObject({ url: "/api/admin/appointments/1/status", body: { status: "completed" } });

    // Cancelling is two deliberate clicks; "Keep It" sends nothing
    await user.click(screen.getByRole("button", { name: "Cancel Booking" }));
    expect(screen.getByText("Cancel this booking?")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Keep It" }));
    expect(calls).toHaveLength(1);

    // A restore the server refuses shows its explanation
    await user.click(screen.getByRole("button", { name: "Restore Booking" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/overlaps another booking/);
  });

  it("validates a new service, creates it, and can hide an existing one", async () => {
    const calls = stubApi();
    const user = userEvent.setup();
    renderDashboard();
    await user.click(screen.getByRole("button", { name: "Services" }));
    expect(await screen.findByText("Classic Cut")).toBeInTheDocument();

    // While the form is open, the only "Add Service" button is its submit button
    await user.click(screen.getByRole("button", { name: "Add Service" }));
    await user.click(screen.getByRole("button", { name: "Add Service" }));
    expect(await screen.findByText("Enter a service name.")).toBeInTheDocument();
    expect(screen.getByText("Enter a price, like 25.")).toBeInTheDocument();
    expect(screen.getByText("Enter the length in minutes, like 30.")).toBeInTheDocument();
    expect(calls).toHaveLength(0);

    await user.type(screen.getByLabelText("Service Name"), "Hot Towel Shave");
    await user.type(screen.getByLabelText("Price (USD)"), "30");
    await user.type(screen.getByLabelText("Length (Minutes)"), "40");
    await user.click(screen.getByRole("button", { name: "Add Service" }));
    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0]).toMatchObject({
      method: "POST",
      url: "/api/admin/services",
      body: { name: "Hot Towel Shave", description: null, price: 30, durationMinutes: 40, isActive: true },
    });
    await waitFor(() => expect(screen.queryByLabelText("Service Name")).not.toBeInTheDocument());

    // Hide an existing service from the public menu
    const card = screen.getByText("Classic Cut").closest("li")!;
    await user.click(within(card).getByRole("button", { name: "Edit" }));
    await user.click(screen.getByLabelText("Show on the website"));
    await user.click(screen.getByRole("button", { name: "Save Changes" }));
    await waitFor(() => expect(calls).toHaveLength(2));
    expect(calls[1]).toMatchObject({ method: "PATCH", url: "/api/admin/services/1", body: { isActive: false, price: 25 } });
  });

  it("edits a barber's services and weekly hours, and refuses closing before opening", async () => {
    const calls = stubApi();
    const user = userEvent.setup();
    renderDashboard();
    await user.click(screen.getByRole("button", { name: "Barbers" }));
    expect(await screen.findByText("Karim")).toBeInTheDocument();
    expect(screen.getByText("Mon")).toBeInTheDocument(); // works Mondays

    await user.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByLabelText("Monday closes"), { target: { value: "09:00" } });
    await user.click(screen.getByRole("button", { name: "Save Changes" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Monday: Closing time must be after opening time.");
    expect(calls).toHaveLength(0);

    // Fix it, add a service, and open Tuesdays
    fireEvent.change(screen.getByLabelText("Monday closes"), { target: { value: "17:00" } });
    await user.click(screen.getByLabelText("Beard Trim"));
    await user.click(screen.getByLabelText("Tuesday"));
    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0]).toMatchObject({ method: "PATCH", url: "/api/admin/barbers/1" });
    expect(calls[0].body).toMatchObject({
      name: "Karim",
      isActive: true,
      serviceIds: [1, 2],
      workingHours: [
        { dayOfWeek: 1, start: "10:00", end: "17:00" },
        { dayOfWeek: 2, start: "10:00", end: "18:00" },
      ],
    });
  });
});
