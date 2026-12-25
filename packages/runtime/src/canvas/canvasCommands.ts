import { t } from "../i18n";
import type { CanvasAnyNode } from "./CanvasDocument";

export type CanvasTool =
  | "select"
  | "hand"
  | "sticky"
  | "text"
  | "frame"
  | "edge"
  | "pin";
export type CanvasCommandId =
  | "select-all"
  | "duplicate"
  | "delete"
  | "group"
  | "ungroup"
  | "lock"
  | "unlock"
  | "align-left"
  | "align-center-x"
  | "align-right"
  | "align-top"
  | "align-center-y"
  | "align-bottom"
  | "distribute-x"
  | "distribute-y"
  | "tidy"
  | "bring-front"
  | "send-back"
  | "nudge-left"
  | "nudge-right"
  | "nudge-up"
  | "nudge-down"
  | "nudge-left-10"
  | "nudge-right-10"
  | "nudge-up-10"
  | "nudge-down-10"
  | "fit-all"
  | "fit-selection"
  | "zoom-in"
  | "zoom-out"
  | "zoom-100"
  | "saved-view"
  | "tool-select"
  | "tool-hand"
  | "tool-sticky"
  | "tool-text"
  | "tool-frame"
  | "tool-edge"
  | "tool-pin"
  | "toggle-minimap"
  | "toggle-grid-snap"
  | "escape";
export interface CanvasCommandContext {
  selection: readonly CanvasAnyNode[];
  nodes: readonly CanvasAnyNode[];
  readOnly: boolean;
  activeCardId: string | null;
  tool: CanvasTool;
}
export interface CanvasCommand {
  id: CanvasCommandId;
  label: string;
  shortcut?: string;
  enabled(ctx: CanvasCommandContext): boolean;
}
export type CanvasCommandRunner = (id: CanvasCommandId) => void;

const always = () => true;
const hasUnlocked = (ctx: CanvasCommandContext, minimum: number): boolean => {
  let count = 0;
  for (const node of ctx.selection) {
    if (node["x-nimbalyst"]?.locked !== true && ++count >= minimum) return true;
  }
  return false;
};
const mutable =
  (minimum = 1) =>
  (ctx: CanvasCommandContext) =>
    !ctx.readOnly && hasUnlocked(ctx, minimum);
const command = (
  id: CanvasCommandId,
  label: string,
  enabled: CanvasCommand["enabled"] = always,
  shortcut?: string
): CanvasCommand => ({ id, label, enabled, ...(shortcut ? { shortcut } : {}) });
export const CANVAS_COMMANDS: readonly CanvasCommand[] = [
  command(
    "select-all",
    t("Select all"),
    (ctx) => ctx.nodes.some((node) => node.type !== "group"),
    "Mod+A"
  ),
  command(
    "duplicate",
    t("Duplicate"),
    (ctx) => !ctx.readOnly && ctx.selection.length > 0,
    "Mod+D"
  ),
  command("delete", t("Delete"), mutable(), "Backspace"),
  command(
    "group",
    t("Group"),
    (ctx) => !ctx.readOnly && ctx.selection.length >= 2,
    "Mod+G"
  ),
  command(
    "ungroup",
    t("Ungroup"),
    (ctx) =>
      !ctx.readOnly &&
      ctx.selection.some((node) => !!node["x-nimbalyst"]?.group),
    "Mod+Shift+G"
  ),
  command("lock", t("Lock"), mutable(), "Mod+Shift+L"),
  command(
    "unlock",
    t("Unlock"),
    (ctx) =>
      !ctx.readOnly &&
      ctx.selection.some((node) => node["x-nimbalyst"]?.locked === true),
    "Mod+Shift+L"
  ),
  command("align-left", t("Align left"), mutable(2)),
  command("align-center-x", t("Align center x"), mutable(2)),
  command("align-right", t("Align right"), mutable(2)),
  command("align-top", t("Align top"), mutable(2)),
  command("align-center-y", t("Align center y"), mutable(2)),
  command("align-bottom", t("Align bottom"), mutable(2)),
  command("distribute-x", t("Distribute horizontally"), mutable(3)),
  command("distribute-y", t("Distribute vertically"), mutable(3)),
  command("tidy", t("Tidy"), mutable(2)),
  command("bring-front", t("Bring to front"), mutable(), "]"),
  command("send-back", t("Send to back"), mutable(), "["),
  command("nudge-left", t("Nudge left"), mutable(), "ArrowLeft"),
  command(
    "nudge-left-10",
    t("Nudge left by 10"),
    mutable(),
    "Shift+ArrowLeft"
  ),
  command("nudge-right", t("Nudge right"), mutable(), "ArrowRight"),
  command(
    "nudge-right-10",
    t("Nudge right by 10"),
    mutable(),
    "Shift+ArrowRight"
  ),
  command("nudge-up", t("Nudge up"), mutable(), "ArrowUp"),
  command(
    "nudge-up-10",
    t("Nudge up by 10"),
    mutable(),
    "Shift+ArrowUp"
  ),
  command("nudge-down", t("Nudge down"), mutable(), "ArrowDown"),
  command(
    "nudge-down-10",
    t("Nudge down by 10"),
    mutable(),
    "Shift+ArrowDown"
  ),
  command("fit-all", t("Fit all"), (ctx) => ctx.nodes.length > 0, "Shift+1"),
  command(
    "fit-selection",
    t("Fit selection"),
    (ctx) => ctx.selection.length > 0,
    "Shift+2"
  ),
  command("zoom-in", t("Zoom in"), always, "+"),
  command("zoom-out", t("Zoom out"), always, "-"),
  command("zoom-100", t("Zoom to 100%"), always, "Mod+0"),
  command("saved-view", t("Restore saved view"), always, "Shift+0"),
  command("tool-select", t("Select tool"), always, "V"),
  command("tool-hand", t("Hand tool"), always, "H"),
  command("tool-sticky", t("Sticky tool"), always, "N"),
  command("tool-text", t("Text tool"), always, "T"),
  command("tool-frame", t("Frame tool"), always, "F"),
  command("tool-edge", t("Edge tool")),
  command("tool-pin", t("Comment tool"), always, "M"),
  command("toggle-minimap", t("Toggle minimap")),
  command("toggle-grid-snap", t("Toggle grid snap")),
  command("escape", t("Cancel or step back"), always, "Escape"),
];
export function getCommand(id: CanvasCommandId): CanvasCommand {
  const command = CANVAS_COMMANDS.find((command) => command.id === id);
  if (!command) throw new Error(`Unknown canvas command: ${id}`);
  return command;
}
