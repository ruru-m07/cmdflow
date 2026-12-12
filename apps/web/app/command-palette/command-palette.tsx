"use client";

import {
  type CmdFlowActionSnapshot,
  type CmdFlowFrameSnapshot,
  type CmdFlowKeybinding,
  type CmdFlowResolvedItem,
  Command,
  useCmdFlow,
  useCmdFlowSelector,
} from "@cmdflow/react";
import { Fragment, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { cn } from "@/lib/utils";
import { ActionPanel } from "./action-panel";
import { Confirmation } from "./confirmation";
import { DetailView } from "./detail-view";
import { FormView } from "./form-view";
import { ListView, type ListViewContext } from "./list-view";

export interface PaletteFooterContext<TData> extends ListViewContext<TData> {
  readonly primaryAction: CmdFlowActionSnapshot | undefined;
  readonly rankingReady: boolean;
}

export interface CommandPaletteProps<TData = unknown> {
  readonly renderListAnnotation?: (context: ListViewContext<TData>) => ReactNode;
  readonly renderItemIcon?: (item: CmdFlowResolvedItem<TData>) => ReactNode;
  readonly renderItemAccessory?: (item: CmdFlowResolvedItem<TData>) => ReactNode;
  readonly renderFooter?: (context: PaletteFooterContext<TData>) => ReactNode;
}

function UnsupportedView({ frame }: { readonly frame: CmdFlowFrameSnapshot }) {
  return (
    <div className="p-6 text-sm text-muted-foreground" role="status">
      No renderer is registered for the “{frame.view.title}” view.
    </div>
  );
}

function ActiveView<TData>({
  renderListAnnotation,
  renderItemIcon,
  renderItemAccessory,
}: CommandPaletteProps<TData>) {
  return (
    <Command.View className="min-w-0">
      {(frame) => {
        switch (frame.view.type) {
          case "list":
            return (
              <ListView
                renderAnnotation={renderListAnnotation}
                renderItemIcon={renderItemIcon}
                renderItemAccessory={renderItemAccessory}
              />
            );
          case "form":
            return <FormView />;
          case "detail":
            return <DetailView />;
          default:
            return <UnsupportedView frame={frame} />;
        }
      }}
    </Command.View>
  );
}

function formatShortcut(shortcut: CmdFlowKeybinding | undefined, fallback: string): string {
  if (!shortcut) return fallback;
  const key =
    shortcut.key.toLowerCase() === "enter"
      ? "↵"
      : shortcut.key.length === 1
        ? shortcut.key.toUpperCase()
        : shortcut.key;
  return [
    shortcut.mod || shortcut.meta ? "⌘" : null,
    shortcut.ctrl ? "⌃" : null,
    shortcut.alt ? "⌥" : null,
    shortcut.shift ? "⇧" : null,
    key,
  ]
    .filter(Boolean)
    .join("");
}

function FooterAction({
  title,
  shortcut,
  disabled,
  onClick,
}: {
  readonly title: string;
  readonly shortcut: string;
  readonly disabled?: boolean;
  readonly onClick: () => void;
}) {
  return (
    <Button variant="ghost" size="sm" disabled={disabled} onClick={onClick}>
      <span className="max-w-40 truncate text-sm text-muted-foreground">{title}</span>
      <Kbd>{shortcut}</Kbd>
    </Button>
  );
}

function DefaultFooter({ frame: mainFrame }: { readonly frame: CmdFlowFrameSnapshot }) {
  const flow = useCmdFlow();
  const actionFrame = useCmdFlowSelector((snapshot) => snapshot.actionFrame);
  const frame = actionFrame ?? mainFrame;
  const submit = !actionFrame && mainFrame.view.type === "form" ? mainFrame.view.submit : undefined;
  const activeItem = frame.items.find((item) => item.candidateId === frame.activeId) ?? null;
  const actions = activeItem?.actions.length ? activeItem.actions : frame.actions;
  const primary = actions.find((action) => action.priority === "primary") ?? actions[0];
  const shortcutActions = actionFrame
    ? []
    : actions.filter((action) => action.shortcut && action.id !== primary?.id);
  const hasMoreActions =
    !actionFrame && actions.some((action) => action.id !== primary?.id && !action.shortcut);

  function run(actionId: string): void {
    void flow.invoke({
      address: { surface: frame.surface, frameId: frame.id },
      candidateId: activeItem?.candidateId,
      actionId,
    });
  }

  return (
    <footer className="flex items-center justify-end gap-3 border-t px-(--panel-x-min-gutter) py-2 text-[0.625rem] text-muted-foreground sm:justify-between">
      <div></div>
      <div className="flex min-w-0 items-center gap-1">
        {submit ? (
          <FooterAction
            title={frame.form.submitting ? "Submitting…" : submit.title}
            shortcut="⌘↵"
            disabled={frame.form.submitting}
            onClick={() => void flow.submitForm({ surface: frame.surface, frameId: frame.id })}
          />
        ) : primary ? (
          <FooterAction
            title={primary.title}
            shortcut={formatShortcut(primary.shortcut, "↵")}
            disabled={primary.disabled}
            onClick={() => run(primary.id)}
          />
        ) : null}
        {shortcutActions.map((action) => (
          <Fragment key={action.id}>
            <Command.Separator className="h-4 w-px bg-border" />
            <FooterAction
              title={action.title}
              shortcut={formatShortcut(action.shortcut, "↵")}
              disabled={action.disabled}
              onClick={() => run(action.id)}
            />
          </Fragment>
        ))}
        {hasMoreActions ? (
          <>
            <Command.Separator className="h-4 w-px bg-border" />
            <Button render={<Command.ActionPanelTrigger />} variant="ghost" size="sm">
              <span className="text-sm text-muted-foreground">Actions</span>
              <Kbd>⌘&nbsp;K</Kbd>
            </Button>
          </>
        ) : null}
      </div>
    </footer>
  );
}

export function CommandPalette<TData = unknown>({
  renderListAnnotation,
  renderItemIcon,
  renderItemAccessory,
  renderFooter,
}: CommandPaletteProps<TData>) {
  const frame = useCmdFlowSelector<CmdFlowFrameSnapshot<TData>, unknown, TData>(
    (snapshot) => snapshot.mainFrame,
  );
  const rankingReady = useCmdFlowSelector((snapshot) => snapshot.rankingReady);
  const executionError = useCmdFlowSelector((snapshot) => {
    const execution = snapshot.executions.at(-1);
    return execution?.status === "error"
      ? (execution.error ?? "The action could not be completed.")
      : null;
  });
  const primaryAction = frame.actions.find((action) => action.priority === "primary");
  const activeItem = frame.items.find((item) => item.candidateId === frame.activeId) ?? null;
  const footer = renderFooter?.({
    frame,
    activeItem,
    primaryAction,
    rankingReady,
  });

  return (
    <Command.Dialog
      className={cn(
        "fixed inset-x-0 top-3 my-0 mx-auto shadow-sm max-h-[calc(100dvh-1.5rem)] w-[calc(100vw-0.75rem)] max-w-170 animate-none overflow-visible rounded-xl border border-border bg-canvas p-0 text-left text-foreground transition-none backdrop:animate-none backdrop:bg-foreground/5 backdrop:transition-none sm:top-[10dvh] sm:max-h-[80dvh] sm:w-[calc(100vw-1.75rem)] **:[[hidden]]:hidden",
        "[--panel-x-min-gutter:--spacing(1.5)]",
        "[--panel-x-inner-gutter:--spacing(3)]",
      )}
      aria-label="Command palette"
    >
      <ActiveView
        renderListAnnotation={renderListAnnotation}
        renderItemIcon={renderItemIcon}
        renderItemAccessory={renderItemAccessory}
      />

      {executionError ? (
        <p
          className="mx-3 mb-3 rounded-md border border-border-strong border-l-2 border-l-foreground bg-panel-raised p-3 text-xs text-foreground"
          role="alert"
        >
          {executionError}
        </p>
      ) : null}

      {footer ?? <DefaultFooter frame={frame} />}

      <ActionPanel />
      <Confirmation />
      <Command.Status className="sr-only" />
    </Command.Dialog>
  );
}
