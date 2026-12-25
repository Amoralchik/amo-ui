// Form and Field validation: when it checks, what it says, and what gets sent.
import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { AmoProvider, Button, Checkbox, Field, Form, IconButton, Input, SelectMenu, type FormProps, type ValidateOn } from "amo-ui";
import { uk } from "amo-ui/locales/uk";
import { expectAccessible } from "./axe";

const role = screen.getByRole;
const box = (name: string) => role("textbox", { name });
const errorOf = (el: HTMLElement) => {
  const ids = el.getAttribute("aria-describedby")?.split(" ") ?? [];
  return ids.map((id) => document.getElementById(id)).find((p) => p?.classList.contains("amo-field__error"))?.textContent ?? null;
};

function Signup(props: Partial<FormProps> & { on?: ValidateOn }) {
  const { on, ...rest } = props;
  return (
    <Form {...rest}>
      <Field label="Call sign" name="callsign" validateOn={on}><Input required minLength={3} /></Field>
      <Field label="Email" name="email" hint="For alerts only" validateOn={on}><Input type="email" /></Field>
      <Button type="submit">Save</Button>
    </Form>
  );
}

describe("on submit", () => {
  test("nothing is sent while a field is wrong; each says why, and focus goes to the first", async () => {
    const user = userEvent.setup();
    const onValues = vi.fn();
    render(<Signup onValues={onValues} />);
    await user.type(box("Email"), "rem");
    expect(errorOf(box("Email"))).toBeNull(); // not before submit
    await user.click(role("button", { name: "Save" }));
    expect(onValues).not.toHaveBeenCalled();
    expect(errorOf(box("Call sign"))).toBe("Fill this in.");
    expect(errorOf(box("Email"))).toBe("Enter an email address, like name@example.com.");
    expect(box("Email").getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(box("Call sign"));
    await expectAccessible();
  });

  test("a shown error checks again on every change, so it goes as soon as the value is right", async () => {
    const user = userEvent.setup();
    const onValues = vi.fn();
    render(<Signup onValues={onValues} />);
    await user.click(role("button", { name: "Save" }));
    await user.type(box("Call sign"), "TR");
    expect(errorOf(box("Call sign"))).toBe("Use at least 3 characters.");
    await user.type(box("Call sign"), "S");
    expect(errorOf(box("Call sign"))).toBeNull();
    expect(box("Call sign").getAttribute("aria-invalid")).toBeNull();
    await user.click(role("button", { name: "Save" }));
    expect(onValues).toHaveBeenCalledExactlyOnceWith({ callsign: "TRS", email: "" }, expect.anything());
  });

  test("onSubmit and a React action only run when every field is right", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((e: { preventDefault(): void }) => e.preventDefault());
    const action = vi.fn();
    const { unmount } = render(<Signup onSubmit={onSubmit} />);
    await user.click(role("button", { name: "Save" }));
    expect(onSubmit).not.toHaveBeenCalled();
    await user.type(box("Call sign"), "TRS");
    await user.click(role("button", { name: "Save" }));
    expect(onSubmit).toHaveBeenCalledOnce();
    unmount();
    render(<Signup action={action} />);
    await user.click(role("button", { name: "Save" }));
    expect(action).not.toHaveBeenCalled();
    await user.type(box("Call sign"), "TRS");
    await user.click(role("button", { name: "Save" }));
    await vi.waitFor(() => expect(action).toHaveBeenCalledOnce());
    expect((action.mock.calls[0]![0] as FormData).get("callsign")).toBe("TRS");
  });
});

test.each([
  ["blur", "after leaving it", false, true],
  ["change", "while typing", true, true],
])("validateOn %s checks %s", async (on, _when, whileTyping, afterBlur) => {
  const user = userEvent.setup();
  render(<Signup on={on as ValidateOn} />);
  await user.type(box("Email"), "rem");
  expect(errorOf(box("Email")) !== null).toBe(whileTyping);
  await user.tab();
  expect(errorOf(box("Email")) !== null).toBe(afterBlur);
});

test("validate() runs after the browser's rules, with the value and the whole form", async () => {
  const user = userEvent.setup();
  render(
    <Form>
      <Field label="Password" name="password"><Input type="password" aria-label="Password" required /></Field>
      <Field label="Again" name="again" validate={(v, values) => v !== values.password && "The passwords differ."}>
        <Input type="password" aria-label="Again" />
      </Field>
      <Button type="submit">Save</Button>
    </Form>,
  );
  const again = screen.getByLabelText("Again");
  await user.type(screen.getByLabelText("Password"), "hunter2");
  await user.type(again, "hunter3");
  await user.click(role("button", { name: "Save" }));
  expect(errorOf(again)).toBe("The passwords differ.");
  expect((again as HTMLInputElement).matches(":invalid")).toBe(true);
  await user.type(again, "{Backspace}2");
  expect(errorOf(again)).toBeNull();
  expect((again as HTMLInputElement).matches(":invalid")).toBe(false);
});

test("server errors show by name until that field changes, and come back with new errors", async () => {
  const user = userEvent.setup();
  function Page() {
    const [errors, setErrors] = useState<Record<string, string>>({ callsign: "Taken." });
    return (
      <>
        <Signup errors={errors} />
        <Button onClick={() => setErrors({ callsign: "Still taken." })}>Again</Button>
      </>
    );
  }
  render(<Page />);
  expect(errorOf(box("Call sign"))).toBe("Taken.");
  expect(errorOf(box("Email"))).toBeNull();
  await user.type(box("Call sign"), "TRS");
  expect(errorOf(box("Call sign"))).toBeNull();
  await user.click(role("button", { name: "Again" }));
  expect(errorOf(box("Call sign"))).toBe("Still taken.");
});

test("an error prop wins, and the root says touched and dirty", async () => {
  const user = userEvent.setup();
  render(<Form><Field label="Name" error="From the parent."><Input defaultValue="Rem" required /></Field><Button type="submit">Save</Button></Form>);
  const field = box("Name").closest(".amo-field")!;
  expect(field.hasAttribute("data-dirty")).toBe(false);
  await user.type(box("Name"), "y");
  expect(field.hasAttribute("data-dirty")).toBe(true);
  expect(field.hasAttribute("data-touched")).toBe(false);
  await user.tab();
  expect(field.hasAttribute("data-touched")).toBe(true);
  await user.clear(box("Name"));
  await user.click(role("button", { name: "Save" }));
  expect(errorOf(box("Name"))).toBe("From the parent.");
});

test("reset clears what the fields found", async () => {
  const user = userEvent.setup();
  render(<Form><Field label="Name"><Input required /></Field><Button type="submit">Save</Button><Button type="reset">Reset</Button></Form>);
  await user.click(role("button", { name: "Save" }));
  expect(errorOf(box("Name"))).toBe("Fill this in.");
  await user.click(role("button", { name: "Reset" }));
  expect(errorOf(box("Name"))).toBeNull();
});

test("a required SelectMenu: the Field reads its hidden value, and a pick clears the error", async () => {
  const user = userEvent.setup();
  const onValues = vi.fn();
  render(
    <Form onValues={onValues}>
      <Field label="Region" name="region" required><SelectMenu options={[{ value: "eu", label: "Frankfurt" }, { value: "ap", label: "Tokyo" }]} /></Field>
      <Button type="submit">Save</Button>
    </Form>,
  );
  const select = role("combobox", { name: "Region" });
  await user.click(role("button", { name: "Save" }));
  expect(errorOf(select)).toBe("Fill this in.");
  expect(document.activeElement).toBe(select);
  await user.click(select);
  await user.click(role("option", { name: "Tokyo" }));
  await vi.waitFor(() => expect(errorOf(select)).toBeNull());
  await user.click(role("button", { name: "Save" }));
  expect(onValues).toHaveBeenCalledWith({ region: "ap" }, expect.anything());
});

test("a Field without a Form checks on blur, and numbers are written in the app's locale", async () => {
  const user = userEvent.setup();
  render(
    <AmoProvider locale="uk-UA" labels={uk}>
      <Field label="Ліміт" validateOn="blur"><Input type="number" min={1000} /></Field>
      <Field label="Код" validateOn="blur"><Input minLength={4} /></Field>
    </AmoProvider>,
  );
  await user.type(screen.getByLabelText("Ліміт"), "5");
  await user.tab();
  expect(errorOf(screen.getByLabelText("Ліміт"))).toBe("Найменше значення: 1 000.");
  await user.type(box("Код"), "12");
  await user.tab();
  expect(errorOf(box("Код"))).toBe("Щонайменше 4 символи.");
});

describe("Checkbox", () => {
  test("without a label it is the checkbox alone, so a label of yours toggles it once", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { container } = render(<label>Select row <Checkbox onChange={onChange} /></label>);
    expect(container.querySelectorAll("label")).toHaveLength(1);
    const box = role("checkbox", { name: "Select row" });
    expect(box.className).toBe("amo-check__box");
    await user.click(screen.getByText("Select row"));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(box).toHaveProperty("checked", true);
    await expectAccessible(container);
  });

  test("with a label it keeps its own", async () => {
    const user = userEvent.setup();
    const { container } = render(<Checkbox label="Remember me" className="mine" />);
    expect(container.firstElementChild!.tagName).toBe("LABEL");
    expect(container.firstElementChild!.className).toBe("amo-check");
    expect(role("checkbox").className).toBe("mine");
    await user.click(screen.getByText("Remember me"));
    expect(role("checkbox", { name: "Remember me" })).toHaveProperty("checked", true);
  });
});

test('Button and IconButton take variant="soft"', () => {
  render(<><Button variant="soft">Later</Button><IconButton variant="soft" label="Pin" icon="✱" /></>);
  expect(role("button", { name: "Later" }).className).toBe("amo-btn amo-btn--soft");
  expect(role("button", { name: "Pin" }).className).toContain("amo-btn--soft");
});
