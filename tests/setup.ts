import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

// jsdom 没有 scrollIntoView：AC1 断言其被调用
Element.prototype.scrollIntoView = vi.fn();

window.setTimeout = window.setTimeout.bind(window);

// TDesign Popup 在 jsdom 下需要 ResizeObserver（缺失时下拉不渲染）
class ResizeObserverPolyfill {
  observe() {}
  unobserve() {}
  disconnect() {}
}
if (typeof globalThis.ResizeObserver === "undefined") {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver =
    ResizeObserverPolyfill;
}
