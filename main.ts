import { object, or } from "@optique/core/constructs";
import { message } from "@optique/core/message";
import { withDefault } from "@optique/core/modifiers";
import { argument, command, constant, option } from "@optique/core/primitives";
import { defineProgram } from "@optique/core/program";
import { string } from "@optique/core/valueparser";
import { run, print } from "@optique/run";

const greetCommand = command(
  "greet",
  object({
    type: constant("greet" as const),
    name: argument(string({ metavar: "NAME" }), {
      description: message`Name of the person to greet`,
    }),
    greeting: withDefault(
      option("-g", "--greeting", string(), {
        description: message`Custom greeting message`,
      }),
      "Hello",
    ),
  }),
  { description: message`Greet someone by name` },
);

const infoCommand = command(
  "info",
  object({
    type: constant("info" as const),
    verbose: option("-v", "--verbose", {
      description: message`Show detailed information`,
    }),
  }),
  { description: message`Show application information` },
);

const parser = or(greetCommand, infoCommand);

const program = defineProgram({
  parser,
  metadata: {
    name: "zipsa",
    version: "0.1.0",
    brief: message`A helpful CLI assistant`,
  },
});

const result = run(program, {
  help: "both",
  version: program.metadata.version,
});

switch (result.type) {
  case "greet":
    print(message`${result.greeting}, ${result.name}!`);
    break;
  case "info":
    print(message`zipsa v0.1.0`);
    if (result.verbose) {
      print(message`Runtime: Deno ${Deno.version.deno}`);
      print(message`TypeScript: ${Deno.version.typescript}`);
      print(message`V8: ${Deno.version.v8}`);
    }
    break;
}
