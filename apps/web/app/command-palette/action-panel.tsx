"use client";

import {
  type CmdFlowActionSnapshot,
  type CmdFlowKeybinding,
  type CmdFlowResolvedItem,
  Command,
} from "@cmdflow/react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { cn } from "@/lib/utils";

export function getShortcutLabel(shortcut: CmdFlowKeybinding): string {
  return [
    shortcut.mod ? "Mod" : null,
    shortcut.ctrl ? "⌃" : null,
    shortcut.meta ? "⌘" : null,
    shortcut.alt ? "⌥" : null,
    shortcut.shift ? "⇧" : null,
    shortcut.key === "Enter"
      ? "↵"
      : shortcut.key === " "
        ? "Space"
        : shortcut.key.toUpperCase(),
  ]
    .filter(Boolean)
    .join(" ");
}

function ActionItem({
  item,
  renderIcon,
}: {
  readonly item: CmdFlowResolvedItem;
  readonly renderIcon?: (action: CmdFlowActionSnapshot) => ReactNode;
}) {
  const action =
    item.actions.find((candidate) => candidate.priority === "primary") ??
    item.actions[0];
  const icon = action ? renderIcon?.(action) : null;

  return (
    <Button
      variant="ghost"
      className={cn(
        "w-full justify-between border-none pr-1.5 shadow-none data-[state=active]:bg-accent",
        action?.destructive
          ? "text-destructive-foreground hover:bg-destructive/10 data-[state=active]:bg-destructive/10 data-pressed:bg-destructive/20 *:data-[slot=button-loading-indicator]:text-foreground"
          : undefined,
      )}
      render={<Command.Item item={item} />}
    >
      <span className="flex items-center gap-2">
        {icon}
        {item.title}
      </span>
      <span>
        {action?.shortcut ? (
          <Kbd>{getShortcutLabel(action.shortcut)}</Kbd>
        ) : null}
      </span>
    </Button>
  );
}

export function ActionPanel({
  renderActionIcon,
}: {
  readonly renderActionIcon?: (action: CmdFlowActionSnapshot) => ReactNode;
}) {
  return (
    <Command.ActionPanel
      className={cn(
        "absolute inset-x-2 bottom-14 z-20 sm:right-3 sm:left-auto sm:w-88 pt-1",
        "bg-[color-mix(in_oklab,var(--color-black)_3%,var(--color-white))] border rounded-xl",
      )}
      aria-label="Contextual actions"
    >
      <Input
        render={<Command.Input />}
        placeholder="Search actions…"
        unstyled
        className="text-sm min-w-0 flex-1 border-0 bg-transparent px-1 pt-4 pb-3 text-foreground placeholder:text-muted-foreground/70"
      />
      <Command.List className="max-h-64 overflow-y-auto overscroll-contain bg-popover rounded-xl border p-1">
        {(item) => (
          <ActionItem
            key={item.candidateId}
            item={item}
            renderIcon={renderActionIcon}
          />
        )}
      </Command.List>
      <Command.Empty className="px-4 py-8 text-center text-xs text-muted-foreground">
        No actions found
      </Command.Empty>
    </Command.ActionPanel>
  );
}
