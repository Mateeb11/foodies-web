import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { normalizeModels } from "../api/models";
import type { Me } from "../api/types";

let me: Me = { id: "u1", email: "a@x.test", display_name: "A", locale: "en", role: "user" };

// RequireAuth needs a session and GET /me; the toggle needs nothing from the API.
vi.mock("../auth/auth", () => ({
  useSession: () => ({ ready: true, signedIn: true }),
  signOut: vi.fn(),
  getAccessToken: vi.fn(async () => "t"),
}));
vi.mock("../api/api", () => ({ api: { me: vi.fn(async () => me) } }));

const { RequireAuth, RequireAdmin, RequireCustomer } = await import("../session");
const { ThemeToggle } = await import("../ui/bits");

afterEach(cleanup);

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<RequireAuth />}>
          <Route path="/" element={<RequireCustomer>chat page</RequireCustomer>} />
          <Route path="/admin" element={<RequireAdmin>admin page</RequireAdmin>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe("role routing", () => {
  it("sends a platform admin from the chat to /admin", async () => {
    me = { ...me, role: "admin" };
    renderAt("/");
    expect(await screen.findByText("admin page")).toBeTruthy();
    expect(screen.queryByText("chat page")).toBeNull();
  });

  it("keeps a regular user out of /admin", async () => {
    me = { ...me, role: "user" };
    renderAt("/admin");
    expect(await screen.findByText("chat page")).toBeTruthy();
    expect(screen.queryByText("admin page")).toBeNull();
  });
});

describe("theme toggle", () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it("starts from the OS setting and remembers an explicit choice", async () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() });
    render(<ThemeToggle />);
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("foodies.theme")).toBeNull();

    await act(async () => fireEvent.click(screen.getByRole("button")));
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(localStorage.getItem("foodies.theme")).toBe("light");

    // A later visit uses the saved choice, not the OS.
    cleanup();
    render(<ThemeToggle />);
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("still toggles when storage is unavailable", async () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() });
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    render(<ThemeToggle />);
    await act(async () => fireEvent.click(screen.getByRole("button")));
    expect(document.documentElement.dataset.theme).toBe("dark");
    spy.mockRestore();
  });
});

describe("normalizeModels", () => {
  it("keeps the API order, prefers a friendly label and falls back to the id", () => {
    expect(
      normalizeModels([
        { id: "google/gemini-3.5-flash-lite", label: "Gemini Flash-Lite" },
        { id: "google/gemini-3.8-flash", name: "Gemini Flash" },
        { id: "x/y" },
        "plain/id",
        { id: "x/y", name: "dup" },
        { id: "" },
      ]),
    ).toEqual([
      { id: "google/gemini-3.5-flash-lite", label: "Gemini Flash-Lite" },
      { id: "google/gemini-3.8-flash", label: "Gemini Flash" },
      { id: "x/y", label: "x/y" },
      { id: "plain/id", label: "plain/id" },
    ]);
    expect(normalizeModels({ models: ["a"] })).toEqual([{ id: "a", label: "a" }]);
    expect(normalizeModels(null)).toEqual([]);
  });
});
