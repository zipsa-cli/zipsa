import { assertEquals } from "@std/assert";
import { object, or } from "@optique/core/constructs";
import { parse } from "@optique/core/parser";
import { withDefault } from "@optique/core/modifiers";
import { argument, command, constant, option } from "@optique/core/primitives";
import { string } from "@optique/core/valueparser";

const greetCommand = command(
  "greet",
  object({
    type: constant("greet" as const),
    name: argument(string()),
    greeting: withDefault(option("-g", "--greeting", string()), "Hello"),
  }),
);

const infoCommand = command(
  "info",
  object({
    type: constant("info" as const),
    verbose: option("-v", "--verbose"),
  }),
);

const parser = or(greetCommand, infoCommand);

Deno.test("greet command parses name", () => {
  const result = parse(parser, ["greet", "World"]);
  assertEquals(result.success, true);
  if (result.success && result.value.type === "greet") {
    assertEquals(result.value.name, "World");
    assertEquals(result.value.greeting, "Hello");
  }
});

Deno.test("greet command parses custom greeting", () => {
  const result = parse(parser, ["greet", "-g", "Hi", "World"]);
  assertEquals(result.success, true);
  if (result.success && result.value.type === "greet") {
    assertEquals(result.value.name, "World");
    assertEquals(result.value.greeting, "Hi");
  }
});

Deno.test("info command parses verbose flag", () => {
  const result = parse(parser, ["info", "--verbose"]);
  assertEquals(result.success, true);
  if (result.success && result.value.type === "info") {
    assertEquals(result.value.verbose, true);
  }
});

Deno.test("info command defaults verbose to false", () => {
  const result = parse(parser, ["info"]);
  assertEquals(result.success, true);
  if (result.success && result.value.type === "info") {
    assertEquals(result.value.verbose, false);
  }
});
