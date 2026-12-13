// @vitest-environment jsdom
// SPEC-030 D6 (S5; AC11): floating "Back to top" and "Go to bottom" buttons.
import { createElement, act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ScrollButtons } from "@/components/scroll-buttons";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const WINDOW = 800;
let host: HTMLElement;
let root: Root;
let scrollTo: ReturnType<typeof vi.fn>;

function setPage(opts: { scrollY: number; scrollHeight: number }) {
  Object.defineProperty(window, "innerHeight", { value: WINDOW, configurable: true });
  Object.defineProperty(window, "scrollY", { value: opts.scrollY, configurable: true });
  Object.defineProperty(document.documentElement, "scrollHeight", { value: opts.scrollHeight, configurable: true });
}

function scrollEvent(scrollY: number, scrollHeight = 5000) {
  setPage({ scrollY, scrollHeight });
  act(() => {
    window.dispatchEvent(new Event("scroll"));
  });
}

function stubMotion(reduce: boolean) {
  window.matchMedia = ((q: string) => ({ matches: reduce && q.includes("prefers-reduced-motion"), media: q })) as typeof window.matchMedia;
}

function mount(scrollY = 0, scrollHeight = 5000) {
  setPage({ scrollY, scrollHeight });
  act(() => root.render(createElement(ScrollButtons)));
}

const top = () => host.querySelector('button[aria-label="Back to top"]') as HTMLButtonElement | null;
const bottom = () => host.querySelector('button[aria-label="Go to bottom"]') as HTMLButtonElement | null;

beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  scrollTo = vi.fn();
  window.scrollTo = scrollTo as unknown as typeof window.scrollTo;
  stubMotion(false);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("ScrollButtons (SPEC-030 D6)", () => {
  it("at the top of a long page: no Back to top, Go to bottom shown", () => {
    mount();
    expect(top()).toBeNull();
    expect(bottom()).not.toBeNull();
    expect(bottom()!.type).toBe("button");
  });

  it("shows Back to top once scrolled past 0.6 of the window", () => {
    mount();
    scrollEvent(0.6 * WINDOW);
    expect(top()).toBeNull(); // exactly 0.6 is not past it
    scrollEvent(0.61 * WINDOW);
    expect(top()).not.toBeNull();
  });

  it("hides Go to bottom within one window height of the bottom", () => {
    mount();
    scrollEvent(5000 - 2 * WINDOW - 1); // just outside
    expect(bottom()).not.toBeNull();
    scrollEvent(5000 - 2 * WINDOW); // scrollY + innerHeight = scrollHeight - innerHeight
    expect(bottom()).toBeNull();
  });

  it("a page no taller than two windows shows neither button at the top", () => {
    mount(0, 2 * WINDOW);
    expect(top()).toBeNull();
    expect(bottom()).toBeNull();
  });

  it("updates on resize too", () => {
    mount(0, 2 * WINDOW);
    expect(bottom()).toBeNull();
    setPage({ scrollY: 0, scrollHeight: 5000 });
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(bottom()).not.toBeNull();
  });

  it("clicks scroll smoothly to the top and to the bottom", () => {
    mount();
    scrollEvent(1000);
    act(() => top()!.click());
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: "smooth" });
    act(() => bottom()!.click());
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 5000, behavior: "smooth" });
  });

  it("jumps under reduced motion", () => {
    stubMotion(true);
    mount();
    scrollEvent(1000);
    act(() => top()!.click());
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: "auto" });
    act(() => bottom()!.click());
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 5000, behavior: "auto" });
  });

  it("works when matchMedia is missing", () => {
    (window as { matchMedia?: unknown }).matchMedia = undefined;
    mount();
    act(() => bottom()!.click());
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 5000, behavior: "smooth" });
  });

  it("removes its listeners on unmount", () => {
    const remove = vi.spyOn(window, "removeEventListener");
    mount();
    act(() => root.unmount());
    expect(remove.mock.calls.map((c) => c[0])).toEqual(expect.arrayContaining(["scroll", "resize"]));
    root = createRoot(host); // so afterEach can unmount
  });

  it("re-reads the page height when it changes without a scroll or resize (ResizeObserver)", () => {
    const seen = { cb: null as null | (() => void), observed: [] as unknown[], disconnected: 0 };
    class FakeRO {
      constructor(cb: () => void) {
        seen.cb = cb;
      }
      observe(el: unknown) {
        seen.observed.push(el);
      }
      disconnect() {
        seen.disconnected += 1;
      }
    }
    (globalThis as { ResizeObserver?: unknown }).ResizeObserver = FakeRO;
    try {
      mount(0, WINDOW); // short page, no buttons
      expect(bottom()).toBeNull();
      expect(seen.observed).toContain(document.body); // layout.tsx: html is h-full, so body is the box that grows
      setPage({ scrollY: 0, scrollHeight: 5000 }); // results load: the page grows, no event
      act(() => seen.cb!());
      expect(bottom()).not.toBeNull();
      act(() => root.unmount());
      expect(seen.disconnected).toBe(1);
      root = createRoot(host);
    } finally {
      delete (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
    }
  });
});
