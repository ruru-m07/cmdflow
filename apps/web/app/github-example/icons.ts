import type { LucideIcon } from "lucide-react";

const icons = new Map<string, LucideIcon>();
const actionIcons = new Map<string, LucideIcon>();

export function registerCommandIcon(id: string, icon: LucideIcon): string {
  icons.set(id, icon);
  return id;
}

export function commandIcon(id: string | undefined): LucideIcon | undefined {
  return id ? icons.get(id) : undefined;
}

export function registerActionIcon(id: string, icon: LucideIcon): string {
  actionIcons.set(id, icon);
  return id;
}

export function actionIcon(id: string | undefined): LucideIcon | undefined {
  return id ? actionIcons.get(id) : undefined;
}
