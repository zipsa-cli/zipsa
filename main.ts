import { message } from "@optique/core/message";
import { defineProgram } from "@optique/core/program";
import { run } from "@optique/run";

import { parser } from "./cli.ts";
import { runSetup } from "./commands/setup.ts";
import { runInit } from "./commands/init.ts";
import { runInstall } from "./commands/install.ts";
import { runApply } from "./commands/apply.ts";
import { runSync } from "./commands/sync.ts";
import { runRemove } from "./commands/remove.ts";

const program = defineProgram({
  parser,
  metadata: {
    name: "zipsa",
    version: "0.1.0",
    brief: message`AI agent plugin manager`,
  },
});

const result = run(program, {
  help: "both",
  version: program.metadata.version,
});

switch (result.type) {
  case "setup":
    await runSetup();
    break;
  case "init":
    await runInit(result.name);
    break;
  case "install":
    await runInstall(result.source);
    break;
  case "apply":
    await runApply({ all: result.all, target: result.target });
    break;
  case "sync":
    await runSync(result.name);
    break;
  case "remove":
    await runRemove(result.name);
    break;
  case "status":
    console.log("status: not implemented yet");
    break;
  case "diff":
    console.log(`diff: not implemented yet (name: ${result.name})`);
    break;
  case "list":
    console.log("list: not implemented yet");
    break;
}
