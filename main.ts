import { message } from "@optique/core/message";
import { defineProgram } from "@optique/core/program";
import { run } from "@optique/run";

import { parser } from "./cli.ts";
import { runSetup } from "./commands/setup.ts";
import { runInit } from "./commands/init.ts";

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
    console.log(`install: not implemented yet (source: ${result.source})`);
    break;
  case "apply":
    console.log(`apply: not implemented yet (target: ${result.target}, all: ${result.all})`);
    break;
  case "sync":
    console.log(`sync: not implemented yet (name: ${result.name})`);
    break;
  case "remove":
    console.log(`remove: not implemented yet (name: ${result.name})`);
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
