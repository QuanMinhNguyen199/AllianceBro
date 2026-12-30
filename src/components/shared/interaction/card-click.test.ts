import { beforeEach, describe, expect, it, vi } from "vitest";
import { findCardAction, handleCardClick } from "./card-click";

// The suite has no DOM: a small tree with just the calls the module makes.
class Node {
  parent: Node | null = null;
  children: Node[] = [];
  clicks: Record<string, unknown>[] = [];
  focus = vi.fn();
  constructor(readonly tag: string, readonly marks: string[] = [], ...children: Node[]) {
    children.forEach((child) => { child.parent = this; this.children.push(child); });
  }
  matches(selector: string) {
    return selector.split(", ").some((part) =>
      part === "tbody > tr" ? this.tag === "tr" : part.startsWith("[") || part.startsWith(":") ? this.marks.includes(part) : this.tag === part);
  }
  closest(selector: string): Node | null {
    return this.matches(selector) ? this : (this.parent?.closest(selector) ?? null);
  }
  querySelector(selector: string): Node | null {
    for (const child of this.children) {
      const found = child.matches(selector) ? child : child.querySelector(selector);
      if (found) return found;
    }
    return null;
  }
  contains(other: Node | null): boolean {
    return other === this || (!!other?.parent && this.contains(other.parent));
  }
  dispatchEvent(event: Record<string, unknown>) { this.clicks.push(event); }
}
class Anchor extends Node {}

const find = (node: Node) => findCardAction(node as unknown as Element) as unknown as Node | null;
const click = (target: Node, extra: Record<string, unknown> = {}) =>
  handleCardClick({ target, button: 0, defaultPrevented: false, ctrlKey: false, metaKey: false, shiftKey: false, ...extra } as never);

let selection = "";
beforeEach(() => {
  selection = "";
  vi.stubGlobal("window", { getSelection: () => selection });
  vi.stubGlobal("HTMLAnchorElement", Anchor);
  vi.stubGlobal("MouseEvent", class { constructor(type: string, init: object) { Object.assign(this, { type }, init); } });
});

describe("entire card click", () => {
  it("runs the marked action from plain content of a row or card", () => {
    const text = new Node("td");
    const action = new Node("button", ["[data-card-action]"]);
    new Node("tr", [], text, new Node("td", [], action));
    click(text);
    expect(action.clicks).toHaveLength(1);
    expect(action.focus).toHaveBeenCalled();
  });

  it("leaves other controls alone", () => {
    const icon = new Node("svg");
    const remove = new Node("button", [], icon);
    const row = new Node("tr", [], remove, new Node("a", ["[data-card-action]"]));
    expect(find(icon)).toBeNull();
    expect(find(row)).not.toBeNull();
  });

  it("does not run a row action from the card around the table", () => {
    const title = new Node("h2");
    new Node("section", ["[data-card]"], title, new Node("tr", [], new Node("button", ["[data-card-action]"])));
    expect(find(title)).toBeNull();
  });

  it("ignores cards without an action and disabled actions", () => {
    const text = new Node("p");
    new Node("section", ["[data-card]"], text);
    expect(find(text)).toBeNull();
    const cell = new Node("td");
    new Node("tr", [], cell, new Node("button", ["[data-card-action]", ":disabled"]));
    expect(find(cell)).toBeNull();
  });

  it("keeps text selection and handled events", () => {
    const text = new Node("td");
    const action = new Node("button", ["[data-card-action]"]);
    new Node("tr", [], text, action);
    selection = "DM-0142";
    click(text);
    selection = "";
    click(text, { defaultPrevented: true });
    click(text, { button: 2 });
    expect(action.clicks).toHaveLength(0);
  });

  it("opens links in a new tab with a modifier or the middle button", () => {
    const text = new Node("td");
    const link = new Anchor("a", ["[data-card-action]"]);
    new Node("tr", [], text, link);
    click(text, { ctrlKey: true });
    click(text, { button: 1 });
    expect(link.clicks).toMatchObject([{ ctrlKey: true, metaKey: false }, { ctrlKey: true, metaKey: true }]);
  });

  it("does not run a button from the middle button", () => {
    const text = new Node("td");
    const button = new Node("button", ["[data-card-action]"]);
    new Node("tr", [], text, button);
    click(text, { button: 1 });
    expect(button.clicks).toHaveLength(0);
  });
});
