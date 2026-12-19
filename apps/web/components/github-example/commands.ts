import type { CmdFlowActionDefinition, CmdFlowCommandDefinition } from "@cmdflow/react";
import {
  Bell,
  BookOpen,
  CircleDot,
  Clipboard,
  Copy,
  CornerDownLeft,
  FolderGit2,
  GitPullRequestArrow,
  GitPullRequestCreateArrow,
  type LucideIcon,
  MessageCircle,
  Moon,
  Power,
  Smile,
  Trash,
} from "lucide-react";
import { github } from "./definitions";
import { registerActionIcon, registerCommandIcon } from "./icons";
import type { GithubContext, GithubItemData, GithubItemKind } from "./types";
import { createPullRequestView, pullRequestListView } from "./views";

type GithubCommand = CmdFlowCommandDefinition<GithubContext, GithubItemData>;

interface ExampleCommand {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly section: string;
  readonly kind?: Exclude<GithubItemKind, "pull-request">;
  readonly icon?: string | LucideIcon;
  readonly primary?: CmdFlowActionDefinition<GithubContext, GithubItemData>;
  readonly actions?: readonly CmdFlowActionDefinition<GithubContext, GithubItemData>[];
}

function copyUrl(id: string): CmdFlowActionDefinition<GithubContext, GithubItemData> {
  return {
    type: "run",
    id: "copy-url",
    title: "Copy URL",
    icon: registerActionIcon("copy-url", Copy),
    priority: "secondary",
    shortcut: { key: "c", shift: true },
    learn: false,
    run: async () => {
      if (!navigator.clipboard) throw new Error("Clipboard access is unavailable.");
      await navigator.clipboard.writeText(`https://github.com/cmdflow/${id}`);
      return { type: "close", target: "actions" };
    },
  };
}

function createRelated(): CmdFlowActionDefinition<GithubContext, GithubItemData> {
  return {
    type: "view",
    id: "create-related",
    title: "Create Related Pull Request",
    icon: registerActionIcon("create-related", GitPullRequestCreateArrow),
    target: "main",
    view: createPullRequestView,
  };
}

function removeAction(): CmdFlowActionDefinition<GithubContext, GithubItemData> {
  return {
    type: "run",
    id: "remove",
    title: "Remove",
    icon: registerActionIcon("remove", Trash),
    destructive: true,
    learn: false,
    run: () => ({ type: "close", target: "actions" }),
  };
}

function exampleCommand({
  id,
  title,
  subtitle,
  section,
  kind = "command",
  icon = "⌘",
  primary,
  actions = [],
}: ExampleCommand): GithubCommand {
  const action =
    primary ??
    ({
      type: "run",
      id: "open",
      title:
        kind === "application"
          ? "Open Application"
          : kind === "quicklink"
            ? "Open Link"
            : "Open Command",
      icon: registerActionIcon("open", CornerDownLeft),
      priority: "primary",
      run: () => ({ type: "close" }),
    } satisfies CmdFlowActionDefinition<GithubContext, GithubItemData>);

  return {
    id,
    title,
    subtitle,
    section,
    keywords: [section.toLowerCase(), kind],
    aliases: [title],
    data: {
      kind,
      icon: typeof icon === "string" ? icon : registerCommandIcon(id, icon),
      accessory: kind === "quicklink" ? "Quicklink" : kind,
    },
    action,
    actions,
  };
}

const commandDefinitions = [
  exampleCommand({
    id: "paste-screenshot",
    title: "Paste Recent Screenshot",
    subtitle: "Screenshots",
    section: "Favorites",
    icon: Clipboard,
  }),
  exampleCommand({
    id: "toggle-appearance",
    title: "Toggle System Appearance",
    subtitle: "System",
    section: "Favorites",
    icon: Moon,
  }),
  exampleCommand({
    id: "shut-down",
    title: "Shut Down",
    subtitle: "System",
    section: "Suggestions",
    icon: Power,
    primary: {
      type: "run",
      id: "shut-down",
      title: "Shut Down",
      icon: registerActionIcon("shut-down", Power),
      priority: "primary",
      destructive: true,
      run: () => ({ type: "close" }),
    },
  }),
  exampleCommand({
    id: "whatsapp",
    title: "WhatsApp",
    subtitle: "Messaging",
    section: "Suggestions",
    kind: "application",
    icon: MessageCircle,
  }),
  exampleCommand({
    id: "emoji",
    title: "Search Emoji & Symbols",
    subtitle: "Raycast",
    section: "Suggestions",
    icon: Smile,
  }),
  exampleCommand({
    id: "create",
    title: "Create Pull Request",
    subtitle: "GitHub",
    section: "Suggestions",
    icon: GitPullRequestCreateArrow,
    primary: {
      type: "view",
      id: "open",
      title: "Create Pull Request",
      icon: registerActionIcon("create-pull-request", GitPullRequestCreateArrow),
      priority: "primary",
      target: "main",
      view: createPullRequestView,
    },
  }),
  exampleCommand({
    id: "pulls",
    title: "My Pull Requests",
    subtitle: "Browse Pull Requests",
    section: "GitHub",
    icon: GitPullRequestArrow,
    primary: {
      type: "view",
      id: "open",
      title: "Browse Pull Requests",
      icon: registerActionIcon("browse-pull-requests", GitPullRequestArrow),
      priority: "primary",
      target: "main",
      view: pullRequestListView,
    },
    actions: [copyUrl("pulls"), createRelated()],
  }),
  exampleCommand({
    id: "issues",
    title: "My Issues",
    subtitle: "Assigned to You",
    section: "GitHub",
    icon: CircleDot,
    actions: [copyUrl("issues"), removeAction()],
  }),
  exampleCommand({
    id: "notifications",
    title: "Notifications",
    subtitle: "Recent Activity",
    section: "GitHub",
    icon: Bell,
    actions: [copyUrl("notifications")],
  }),
  exampleCommand({
    id: "docs",
    title: "Open CmdFlow Documentation",
    subtitle: "cmdflow.dev",
    section: "Quicklinks",
    kind: "quicklink",
    icon: BookOpen,
    actions: [copyUrl("docs")],
  }),
  exampleCommand({
    id: "repos",
    title: "Browse Repositories",
    subtitle: "Recently Visited",
    section: "Quicklinks",
    kind: "quicklink",
    icon: FolderGit2,
    actions: [copyUrl("repos"), removeAction()],
  }),
] satisfies readonly GithubCommand[];

export const githubCommands = github.commands(
  commandDefinitions.map((command, providerRank) => ({
    ...command,
    providerRank,
    personalize: false,
  })),
);
