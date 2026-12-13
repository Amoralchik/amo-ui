import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { AccentPicker, ColorEditor, ColorPicker, Swatch, ThemeProvider } from "amo-ui";
import { hexToHsv, hsvToHex, parseHex } from "../src/color";
import { expectAccessible } from "./axe";

const user = userEvent.setup();
const area = () => screen.getByRole("slider", { name: "Saturation and brightness" });
const hue = () => screen.getByRole("slider", { name: "Hue" });
const hex = () => screen.getByRole<HTMLInputElement>("textbox", { name: "Hex" });
const button = (name: string | RegExp) => screen.getByRole("button", { name });
beforeEach(() => localStorage.clear());

test("a hex color survives the way to HSV and back", () => {
  for (let n = 0; n < 0xffffff; n += 4099) {
    const color = `#${n.toString(16).padStart(6, "0")}`;
    expect(hsvToHex(hexToHsv(color))).toBe(color);
  }
  expect(["#ABC", " c8ec2c ", "#12", "red", "", null].map(parseHex)).toEqual(["#aabbcc", "#c8ec2c", null, null, null, null]);
});

describe("ColorEditor", () => {
  function setup(props: { value?: string; defaultValue?: string | null }) {
    const onChange = vi.fn(), onChangeEnd = vi.fn();
    const view = render(<ColorEditor onChange={onChange} onChangeEnd={onChangeEnd} {...props} />);
    return { ...view, onChange, onChangeEnd };
  }

  test("the keyboard: one step, ten with Shift or a Page key", async () => {
    const { onChange, onChangeEnd } = setup({ defaultValue: "#804040" }); // 0°, 50%, 50%
    await expectAccessible();
    await user.tab();
    expect(document.activeElement).toBe(area());
    const at = (text: string) => expect(area().getAttribute("aria-valuetext")).toBe(text);
    await user.keyboard("{ArrowRight}");
    at("Saturation 51%, brightness 50%");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}{ArrowUp}{PageDown}");
    at("Saturation 41%, brightness 41%");
    await user.keyboard("{Home}");
    at("Saturation 0%, brightness 41%");
    await user.tab();
    await user.keyboard("{PageUp}{ArrowUp}{ArrowLeft}");
    expect(hue().getAttribute("aria-valuetext")).toBe("10°");
    expect(onChangeEnd).toHaveBeenCalledTimes(5); // not for the hue of a gray
    expect(onChange.mock.lastCall).toEqual(["#696969"]);
  });

  test("the hue is kept through gray and black", async () => {
    function App() {
      const [color, setColor] = useState("#2060c0");
      return <ColorEditor value={color} onChange={setColor} />;
    }
    render(<App />);
    const before = hue().getAttribute("aria-valuenow");
    area().focus();
    await user.keyboard("{Home}");
    expect(hue().getAttribute("aria-valuenow")).toBe(before);
    for (let i = 0; i < 9; i++) await user.keyboard("{PageDown}");
    expect(hex().value).toBe("#000000");
    await user.keyboard("{End}");
    for (let i = 0; i < 9; i++) await user.keyboard("{PageUp}");
    expect(hue().getAttribute("aria-valuenow")).toBe(before);
    expect(hex().value).not.toBe("#000000");
  });

  test("the hex field takes valid colors only", async () => {
    const onSubmit = vi.fn();
    const onChange = vi.fn(), onChangeEnd = vi.fn();
    render(<form onSubmit={onSubmit}><ColorEditor defaultValue="#112233" onChange={onChange} onChangeEnd={onChangeEnd} /></form>);
    await user.clear(hex());
    await user.type(hex(), "#zz{Enter}");
    expect(hex().getAttribute("aria-invalid")).toBe("true");
    await user.tab();
    expect(hex().value).toBe("#112233");
    expect(onChange).not.toHaveBeenCalled();
    await user.clear(hex());
    await user.type(hex(), "ABC{Enter}");
    expect([onChange.mock.calls, onChangeEnd.mock.calls, hex().value]).toEqual([[["#aabbcc"]], [["#aabbcc"]], "#aabbcc"]);
    await user.clear(hex());
    await user.type(hex(), "#00ff00");
    expect(onChange).toHaveBeenLastCalledWith("#00ff00"); // live, as soon as it is complete
    expect(onChangeEnd).toHaveBeenCalledTimes(1);
    await user.tab();
    expect(onChangeEnd).toHaveBeenLastCalledWith("#00ff00");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test("a drag: many changes, one end, and mirrored in right-to-left text", () => {
    const onChange = vi.fn(), onChangeEnd = vi.fn();
    render(<div dir="rtl" style={{ direction: "rtl" }}><ColorEditor onChange={onChange} onChangeEnd={onChangeEnd} /></div>);
    const box = area().parentElement!;
    Object.defineProperties(box, { clientWidth: { value: 200 }, clientHeight: { value: 100 } });
    const at = (clientX: number, clientY: number) => ({ clientX, clientY, pointerId: 1, button: 0 });
    fireEvent.pointerMove(box, at(5, 5));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.pointerDown(box, at(100, 0));
    expect(area().getAttribute("aria-valuetext")).toBe("Saturation 50%, brightness 100%");
    expect(document.activeElement).toBe(area());
    fireEvent.pointerMove(box, at(50, 50));
    fireEvent.pointerMove(box, { ...at(0, 0), pointerId: 2 }); // a second finger
    expect(area().getAttribute("aria-valuetext")).toBe("Saturation 75%, brightness 50%");
    fireEvent.pointerMove(box, at(-500, 900)); // outside
    expect(area().getAttribute("aria-valuetext")).toBe("Saturation 100%, brightness 0%");
    expect(onChangeEnd).not.toHaveBeenCalled();
    fireEvent.pointerUp(box, at(0, 0));
    fireEvent.lostPointerCapture(box, at(0, 0));
    expect(onChangeEnd.mock.calls).toEqual([["#000000"]]);
  });
});

describe("ColorPicker", () => {
  const sent = () => document.querySelector<HTMLInputElement>("input[name=c]")!.value;

  test("opens on the color, submits it, and clears", async () => {
    const onChangeEnd = vi.fn();
    render(<ColorPicker aria-label="Role" name="c" defaultValue="#804040" clearable onChangeEnd={onChangeEnd} />);
    expect(sent()).toBe("#804040");
    await user.click(button("Role"));
    expect(document.activeElement).toBe(area());
    await expectAccessible();
    await user.keyboard("{End}");
    expect(sent()).toBe("#800000");
    await user.click(button("Clear"));
    expect(sent()).toBe("");
    expect(onChangeEnd.mock.calls).toEqual([["#800000"], [null]]);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button("Role").textContent).toBe("Pick a color");
  });

  test("a short hex is kept when the panel closes over it", async () => {
    const onChangeEnd = vi.fn();
    render(<><ColorPicker aria-label="Role" name="c" onChangeEnd={onChangeEnd} /><p>outside</p></>);
    await user.click(button("Role"));
    await user.type(hex(), "#f00");
    await user.click(screen.getByText("outside"));
    expect([sent(), onChangeEnd.mock.calls]).toEqual(["#ff0000", [["#ff0000"]]]);
  });

  test("from no color, the first pick counts even if it is where the editor starts", async () => {
    const onChange = vi.fn();
    render(<ColorPicker aria-label="Role" onChange={onChange} />);
    await user.click(button("Role"));
    await user.keyboard("{End}");
    expect(onChange.mock.calls).toEqual([["#ff0000"]]);
  });
});

describe("AccentPicker", () => {
  const root = document.documentElement;
  test("presets and a custom color, with one tab stop", async () => {
    const onChangeEnd = vi.fn();
    render(<ThemeProvider accents={{ lime: "#c4ff00", night: "#101040" }}><AccentPicker names={{ lime: "Lime" }} onChangeEnd={onChangeEnd} /></ThemeProvider>);
    await expectAccessible();
    await user.tab();
    expect(document.activeElement).toBe(button("Lime"));
    await user.keyboard("{ArrowRight}{Enter}");
    expect(root.dataset.accent).toBe("night");
    expect(button("night").getAttribute("aria-pressed")).toBe("true");
    expect(onChangeEnd).toHaveBeenLastCalledWith({ accent: "night", customAccent: null });
    await user.keyboard("{End}{Enter}");
    // It opens on the accent in use, and changes nothing until a color is picked.
    expect(hex().value).toBe("#101040");
    expect(root.dataset.accent).toBe("night");
    await user.clear(hex());
    await user.type(hex(), "#ff2f8e{Enter}");
    expect(root.dataset.accent).toBe("custom");
    expect(onChangeEnd).toHaveBeenLastCalledWith({ accent: "custom", customAccent: "#ff2f8e" });
    await user.keyboard("{Escape}");
    expect(document.activeElement).toBe(button("Custom color"));
    expect(button("Custom color").getAttribute("aria-pressed")).toBe("true");

    await user.click(button("Lime"));
    await user.click(button("Custom color")); // remembered
    expect(root.dataset.accent).toBe("custom");
    expect(hex().value).toBe("#ff2f8e");
  });
});

test("the tick of a swatch is ink or white, whichever reads better", () => {
  const { container } = render(<><Swatch checked color="#c8ec2c" /><Swatch checked color="#1a3cff" /><Swatch checked color={["#ffffff", "#1a3cff"]} label="Pair" /></>);
  const on = [...container.children].map((el) => (el as HTMLElement).style.getPropertyValue("--_on"));
  expect(on.slice(0, 2)).toEqual(["#0c0c0e", "#ffffff"]);
  expect(screen.getByRole("img", { name: "Pair" })).toBe(container.lastChild);
});
