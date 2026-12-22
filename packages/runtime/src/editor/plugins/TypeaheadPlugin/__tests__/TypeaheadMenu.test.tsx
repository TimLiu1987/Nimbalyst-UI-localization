import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  TypeaheadMenuContent,
  type TypeaheadMenuOption,
} from "../TypeaheadMenu";

describe("TypeaheadMenuContent", () => {
  it("portals outside the editor scroller so the menu is not clipped", async () => {
    const editorScroller = document.createElement("div");
    editorScroller.dataset.testid = "editor-scroller";
    editorScroller.style.overflow = "auto";
    document.body.appendChild(editorScroller);

    const option: TypeaheadMenuOption = {
      id: "shared-document",
      label: "Features/a-long-shared-document-name.md",
      onSelect: () => {},
    };

    render(
      <TypeaheadMenuContent
        resolution={{
          getRect: () =>
            DOMRect.fromRect({ x: 640, y: 64, width: 1, height: 24 }),
        }}
        options={[option]}
        selectedIndex={0}
        onSelectOption={() => {}}
        onSetSelectedIndex={() => {}}
        anchorElem={editorScroller}
        minWidth={350}
        maxWidth={500}
        maxHeight={400}
      />,
      { container: editorScroller }
    );

    const menu = await screen.findByRole("listbox");
    expect(editorScroller.contains(menu)).toBe(false);
    expect(document.body.contains(menu)).toBe(true);
  });

  describe("near the bottom of the window", () => {
    afterEach(() => vi.restoreAllMocks());

    it("opens above the caret and stays there at full height while the results change", async () => {
      // jsdom has no layout: a 768px window, and a menu as tall as its options allow.
      vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(768);
      vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1200);
      vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(300);
      vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (this: HTMLElement) {
        const natural = 20 + 32 * this.querySelectorAll('[role="option"]').length;
        return Math.min(natural, parseFloat(this.style.maxHeight) || Infinity);
      });

      const menu = (count: number) => (
        <TypeaheadMenuContent
          resolution={{ getRect: () => DOMRect.fromRect({ x: 300, y: 710, width: 8, height: 20 }) }}
          options={Array.from({ length: count }, (_, i) => ({ id: `o${i}`, label: `Option ${i}`, onSelect: () => {} }))}
          selectedIndex={0}
          onSelectOption={() => {}}
          onSetSelectedIndex={() => {}}
        />
      );
      const { rerender } = render(menu(0));
      for (const [count, height] of [[0, 20], [30, 500], [1, 52], [30, 500]]) {
        rerender(menu(count));
        await waitFor(() => {
          const element = screen.getByRole("listbox");
          const top = Number(/translate\(\S+ (-?[\d.]+)px\)/.exec(element.style.transform)?.[1]);
          expect({ count, top, height: element.offsetHeight }).toEqual({ count, top: 710 - height, height });
        });
      }
    });
  });
});
