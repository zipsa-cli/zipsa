import { object, or } from "@optique/core/constructs";
import { message } from "@optique/core/message";
import { withDefault } from "@optique/core/modifiers";
import { argument, command, constant, option } from "@optique/core/primitives";
import { string } from "@optique/core/valueparser";

const setupCommand = command(
  "setup",
  object({
    type: constant("setup" as const),
  }),
  { description: message`Create initial config and plugin directories` },
);

const initCommand = command(
  "init",
  object({
    type: constant("init" as const),
    name: argument(string({ metavar: "NAME" }), {
      description: message`Name for the new plugin`,
    }),
  }),
  { description: message`Scaffold a new plugin project` },
);

const installCommand = command(
  "install",
  object({
    type: constant("install" as const),
    source: argument(string({ metavar: "SOURCE" }), {
      description: message`Git URL or local path`,
    }),
  }),
  { description: message`Install a plugin from a URL or local path` },
);

const applyCommand = command(
  "apply",
  object({
    type: constant("apply" as const),
    target: withDefault(
      argument(string({ metavar: "TARGET" }), {
        description: message`Use '.' to apply current plugin`,
      }),
      "",
    ),
    all: option("-a", "--all", {
      description: message`Apply all plugins from config`,
    }),
  }),
  { description: message`Apply plugin symlinks to agent paths` },
);

const syncCommand = command(
  "sync",
  object({
    type: constant("sync" as const),
    name: withDefault(
      argument(string({ metavar: "NAME" }), {
        description: message`Plugin name (omit for all)`,
      }),
      "",
    ),
  }),
  { description: message`Pull updates for remote plugins` },
);

const removeCommand = command(
  "remove",
  object({
    type: constant("remove" as const),
    name: argument(string({ metavar: "NAME" }), {
      description: message`Plugin name to remove`,
    }),
  }),
  { description: message`Remove a plugin and its symlinks` },
);

const statusCommand = command(
  "status",
  object({
    type: constant("status" as const),
  }),
  { description: message`Show status of all plugins` },
);

const diffCommand = command(
  "diff",
  object({
    type: constant("diff" as const),
    name: argument(string({ metavar: "NAME" }), {
      description: message`Plugin name to diff`,
    }),
  }),
  { description: message`Show git diff for a remote plugin` },
);

const listCommand = command(
  "list",
  object({
    type: constant("list" as const),
  }),
  { description: message`List installed plugins` },
);

export const parser = or(
  setupCommand,
  initCommand,
  installCommand,
  applyCommand,
  syncCommand,
  removeCommand,
  statusCommand,
  diffCommand,
  listCommand,
);
