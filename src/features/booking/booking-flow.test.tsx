import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TestProviders } from "@/test/providers";
import { BookingFlow } from "./index";

const SLOT = { startsAt: "2030-01-07T08:00:00.000Z", endsAt: "2030-01-07T08:30:00.000Z" };

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

/** A fake API, so the test needs no server or database. Returns the list of POST bodies it received. */
function stubApi(bookingStatus: 201 | 409 = 201) {
  const posts: unknown[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.startsWith("/api/services"))
        return json([{ id: 1, name: "Classic Cut", description: "Clean finish.", price: 25, durationMinutes: 30 }]);
      if (url.startsWith("/api/barbers"))
        return json([{ id: 1, name: "Karim", bio: "Fades.", photoUrl: null }]);
      if (url.startsWith("/api/slots")) return json({ timezone: "Asia/Beirut", durationMinutes: 30, slots: [SLOT] });
      if (url.startsWith("/api/appointments") && init?.method === "POST") {
        posts.push(JSON.parse(String(init.body)));
        return bookingStatus === 409 ? json({ error: "That time was just taken" }, 409) : json({ id: 42, ...SLOT }, 201);
      }
      return json({ error: "Not found" }, 404);
    }),
  );
  return posts;
}

const renderFlow = (user: { fullName: string } | null = null) =>
  render(
    <TestProviders>
      <BookingFlow user={user} />
    </TestProviders>,
  );

async function pickThroughToConfirm(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole("button", { name: /Classic Cut/ }));
  await user.click(await screen.findByRole("button", { name: /Karim/ }));
  await user.click(await screen.findByRole("button", { name: /10:00/ }));
  await screen.findByRole("heading", { name: "Confirm Your Booking" });
}

async function fillAndSubmit(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Your Name"), "Rami Khoury");
  await user.type(screen.getByLabelText("Phone Number"), "+961 70 123456");
  await user.click(screen.getByRole("button", { name: "Confirm Booking" }));
}

describe("BookingFlow", () => {
  beforeEach(() => window.history.replaceState(null, "", "/book"));
  afterEach(() => vi.unstubAllGlobals());

  it("walks through all four steps and books", async () => {
    const posts = stubApi();
    const user = userEvent.setup();
    renderFlow();
    await pickThroughToConfirm(user);

    // Choices are kept in the URL
    await waitFor(() => expect(window.location.search).toContain("service=1"));
    expect(window.location.search).toContain("barber=1");

    // Empty form shows inline errors that say how to fix them
    await user.click(screen.getByRole("button", { name: "Confirm Booking" }));
    expect(await screen.findByText("Enter your full name.")).toBeInTheDocument();
    expect(screen.getByText(/Enter a phone number like/)).toBeInTheDocument();
    expect(posts).toHaveLength(0);

    await fillAndSubmit(user);
    expect(await screen.findByText(/See you soon, Rami Khoury/)).toBeInTheDocument();
    expect(screen.getByText(/Booking reference #42/)).toBeInTheDocument();
    expect(posts[0]).toMatchObject({
      serviceId: 1,
      barberId: 1,
      startsAt: SLOT.startsAt,
      guestName: "Rami Khoury",
      guestPhone: "+961 70 123456",
    });
  });

  it("books in one click for a signed-in customer, with no contact form", async () => {
    const posts = stubApi();
    const user = userEvent.setup();
    renderFlow({ fullName: "Rami Khoury" });
    await pickThroughToConfirm(user);

    expect(screen.queryByLabelText("Your Name")).not.toBeInTheDocument();
    expect(screen.getByText("Rami Khoury")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Confirm Booking" }));
    expect(await screen.findByText(/See you soon, Rami Khoury/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View My Appointments" })).toHaveAttribute("href", "/appointments");
    expect(posts[0]).toMatchObject({ serviceId: 1, barberId: 1, startsAt: SLOT.startsAt });
    expect(posts[0]).not.toHaveProperty("guestName");
  });

  it("goes back to the time step with a message when the slot was just taken", async () => {
    stubApi(409);
    const user = userEvent.setup();
    renderFlow();
    await pickThroughToConfirm(user);
    await fillAndSubmit(user);

    expect(await screen.findByRole("alert")).toHaveTextContent(/just taken/);
    expect(await screen.findByRole("heading", { name: /Pick a Date/ })).toBeInTheDocument();
  });

  it("opens straight at the right step from a shared link", async () => {
    stubApi();
    window.history.replaceState(null, "", "/book?service=1&barber=1");
    renderFlow();
    expect(await screen.findByRole("heading", { name: /Pick a Date/ })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: /10:00/ })).toBeInTheDocument();
  });
});
