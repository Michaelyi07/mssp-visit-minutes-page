// 共享测试工具：TDesign 组件包装层定位与 disabled 断言。
import { screen } from "@testing-library/react";
import { expect } from "vitest";

/** 取包装层内的原生输入元素（TDesign Input/Textarea 把 data-testid 落在根 div）。 */
export function innerInput(testid: string): HTMLInputElement {
  const wrapper = screen.getByTestId(testid);
  const el = wrapper.querySelector("input,textarea");
  if (!el) throw new Error(`no native input inside [data-testid=${testid}]`);
  return el as HTMLInputElement;
}

/**
 * TDesign Button 在 disabled 时渲染为 <div class="t-button t-is-disabled">
 * （无原生 disabled 语义），统一按「原生 disabled 属性 + t-is-disabled class」判定。
 */
export function expectDisabled(el: HTMLElement) {
  const isDisabled =
    (el as HTMLButtonElement).disabled === true ||
    el.getAttribute("disabled") !== null ||
    el.classList.contains("t-is-disabled");
  expect(isDisabled, `expected element to be disabled: ${el.outerHTML.slice(0, 120)}`).toBe(true);
}

export function expectEnabled(el: HTMLElement) {
  const isDisabled =
    (el as HTMLButtonElement).disabled === true ||
    el.getAttribute("disabled") !== null ||
    el.classList.contains("t-is-disabled");
  expect(isDisabled, `expected element to be enabled: ${el.outerHTML.slice(0, 120)}`).toBe(false);
}

import { fireEvent } from "@testing-library/react";

/**
 * 受控输入的可靠设值：直接触发原生 change（TDesign Input/Textarea 的 onChange
 * 会以目标值为参数被调用，绕开 userEvent 逐字输入在慢环境下的时序问题）。
 */
export function setNativeValue(testid: string, value: string) {
  const el = innerInput(testid);
  fireEvent.change(el, { target: { value } });
  return el;
}
