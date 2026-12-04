import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TestProviders } from "@/test/providers";
import { LoginForm, RegisterForm } from "./index";

const user = { id: 1, fullName: "Rami Khoury", email: "rami@example.com", phone: null, role: "customer" };

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function stub(handler: (url: string, body: Record<string, unknown>) => Response) {
  const calls: { url: string; body: Record<string, unknown> }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      calls.push({ url: String(input), body });
      return handler(String(input), body);
    }),
  );
  return calls;
}

describe("LoginForm", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("explains problems inline, shows the server's message, and calls onSuccess on a good login", async () => {
    const calls = stub((_, body) =>
      body.password === "right-password" ? json({ user }) : json({ error: "Incorrect email or password." }, 401),
    );
    const onSuccess = vi.fn();
    const u = userEvent.setup();
    render(
      <TestProviders>
        <LoginForm onSuccess={onSuccess} />
      </TestProviders>,
    );

    await u.click(screen.getByRole("button", { name: "Log In" }));
    expect(await screen.findByText(/Enter a valid email address/)).toBeInTheDocument();
    expect(screen.getByText("Enter your password.")).toBeInTheDocument();
    expect(calls).toHaveLength(0);

    await u.type(screen.getByLabelText("Email"), "rami@example.com");
    await u.type(screen.getByLabelText("Password"), "wrong-password");
    await u.click(screen.getByRole("button", { name: "Log In" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Incorrect email or password.");
    expect(onSuccess).not.toHaveBeenCalled();

    await u.clear(screen.getByLabelText("Password"));
    await u.type(screen.getByLabelText("Password"), "right-password");
    await u.click(screen.getByRole("button", { name: "Log In" }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalledOnce());
  });
});

describe("RegisterForm", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("checks the password length, sends optional phone only when given, and reports a taken email", async () => {
    const calls = stub((_, body) =>
      body.email === "taken@example.com"
        ? json({ error: "An account with that email already exists. Try logging in." }, 409)
        : json({ user }, 201),
    );
    const onSuccess = vi.fn();
    const u = userEvent.setup();
    render(
      <TestProviders>
        <RegisterForm onSuccess={onSuccess} />
      </TestProviders>,
    );

    await u.type(screen.getByLabelText("Full Name"), "Rami Khoury");
    await u.type(screen.getByLabelText("Email"), "taken@example.com");
    await u.type(screen.getByLabelText("Password"), "short");
    await u.click(screen.getByRole("button", { name: "Create Account" }));
    expect(await screen.findByText("Too short. Use at least 8 characters.")).toBeInTheDocument();
    expect(calls).toHaveLength(0);

    await u.clear(screen.getByLabelText("Password"));
    await u.type(screen.getByLabelText("Password"), "long-enough-password");
    await u.click(screen.getByRole("button", { name: "Create Account" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/already exists/);

    await u.clear(screen.getByLabelText("Email"));
    await u.type(screen.getByLabelText("Email"), "new@example.com");
    await u.click(screen.getByRole("button", { name: "Create Account" }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalledOnce());
    expect(calls.at(-1)!.body).toMatchObject({ fullName: "Rami Khoury", email: "new@example.com" });
    expect(calls.at(-1)!.body.phone).toBeUndefined(); // left empty, so not sent
  });
});
