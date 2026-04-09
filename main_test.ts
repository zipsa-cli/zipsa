import { assertEquals } from "@std/assert";
import { parse } from "@optique/core/parser";
import { parser } from "./cli.ts";

Deno.test("setup command parses", () => {
  const result = parse(parser, ["setup"]);
  assertEquals(result.success, true);
  if (result.success) {
    assertEquals(result.value.type, "setup");
  }
});

Deno.test("init command parses name", () => {
  const result = parse(parser, ["init", "my-plugin"]);
  assertEquals(result.success, true);
  if (result.success && result.value.type === "init") {
    assertEquals(result.value.name, "my-plugin");
  }
});

Deno.test("install command parses source URL", () => {
  const result = parse(parser, ["install", "https://github.com/obra/superpowers"]);
  assertEquals(result.success, true);
  if (result.success && result.value.type === "install") {
    assertEquals(result.value.source, "https://github.com/obra/superpowers");
  }
});

Deno.test("install command parses local path", () => {
  const result = parse(parser, ["install", "~/personal/helloworld"]);
  assertEquals(result.success, true);
  if (result.success && result.value.type === "install") {
    assertEquals(result.value.source, "~/personal/helloworld");
  }
});

Deno.test("apply command parses dot target", () => {
  const result = parse(parser, ["apply", "."]);
  assertEquals(result.success, true);
  if (result.success && result.value.type === "apply") {
    assertEquals(result.value.target, ".");
    assertEquals(result.value.all, false);
  }
});

Deno.test("apply command parses --all flag", () => {
  const result = parse(parser, ["apply", "--all"]);
  assertEquals(result.success, true);
  if (result.success && result.value.type === "apply") {
    assertEquals(result.value.all, true);
  }
});

Deno.test("sync command parses without name", () => {
  const result = parse(parser, ["sync"]);
  assertEquals(result.success, true);
  if (result.success && result.value.type === "sync") {
    assertEquals(result.value.name, "");
  }
});

Deno.test("sync command parses with name", () => {
  const result = parse(parser, ["sync", "superpowers"]);
  assertEquals(result.success, true);
  if (result.success && result.value.type === "sync") {
    assertEquals(result.value.name, "superpowers");
  }
});

Deno.test("remove command parses name", () => {
  const result = parse(parser, ["remove", "superpowers"]);
  assertEquals(result.success, true);
  if (result.success && result.value.type === "remove") {
    assertEquals(result.value.name, "superpowers");
  }
});

Deno.test("status command parses", () => {
  const result = parse(parser, ["status"]);
  assertEquals(result.success, true);
  if (result.success) {
    assertEquals(result.value.type, "status");
  }
});

Deno.test("diff command parses name", () => {
  const result = parse(parser, ["diff", "superpowers"]);
  assertEquals(result.success, true);
  if (result.success && result.value.type === "diff") {
    assertEquals(result.value.name, "superpowers");
  }
});

Deno.test("list command parses", () => {
  const result = parse(parser, ["list"]);
  assertEquals(result.success, true);
  if (result.success) {
    assertEquals(result.value.type, "list");
  }
});
