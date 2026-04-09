import { assertEquals, assertRejects } from "@std/assert";
import {
  addPlugin,
  defaultConfig,
  loadConfig,
  removePlugin,
  saveConfig,
} from "./config.ts";
import type { ZipsaConfig } from "./types.ts";

Deno.test("defaultConfig has standard targets and empty plugins", () => {
  const config = defaultConfig();
  assertEquals(Object.keys(config.targets).length, 3);
  assertEquals(config.targets.claude, "~/.claude/plugins");
  assertEquals(config.targets.codex, "~/.agents/skills");
  assertEquals(config.targets.cursor, "~/.cursor/plugins");
  assertEquals(Object.keys(config.plugins).length, 0);
});

Deno.test("saveConfig and loadConfig round-trip", async () => {
  const tmpDir = await Deno.makeTempDir();
  const tmpFile = `${tmpDir}/zipsa.yaml`;

  const config: ZipsaConfig = {
    targets: { claude: "~/.claude/plugins" },
    plugins: {
      superpowers: {
        source: "https://github.com/obra/superpowers",
        targets: ["claude"],
      },
    },
  };

  await saveConfig(config, tmpFile);
  const loaded = await loadConfig(tmpFile);

  assertEquals(loaded.targets.claude, "~/.claude/plugins");
  assertEquals(loaded.plugins.superpowers.source, "https://github.com/obra/superpowers");
  assertEquals(loaded.plugins.superpowers.targets, ["claude"]);

  await Deno.remove(tmpDir, { recursive: true });
});

Deno.test("loadConfig throws when file not found", async () => {
  await assertRejects(
    () => loadConfig("/nonexistent/path/zipsa.yaml"),
    Error,
    "zipsa is not initialized",
  );
});

Deno.test("loadConfig migrates legacy codex target", async () => {
  const tmpDir = await Deno.makeTempDir();
  const tmpFile = `${tmpDir}/zipsa.yaml`;

  await Deno.writeTextFile(
    tmpFile,
    [
      "targets:",
      "  codex: ~/.codex/plugins",
      "plugins: {}",
      "",
    ].join("\n"),
  );

  const loaded = await loadConfig(tmpFile);
  assertEquals(loaded.targets.codex, "~/.agents/skills");

  await Deno.remove(tmpDir, { recursive: true });
});

Deno.test("loadConfig migrates interim codex target", async () => {
  const tmpDir = await Deno.makeTempDir();
  const tmpFile = `${tmpDir}/zipsa.yaml`;

  await Deno.writeTextFile(
    tmpFile,
    [
      "targets:",
      "  codex: ~/plugins",
      "plugins: {}",
      "",
    ].join("\n"),
  );

  const loaded = await loadConfig(tmpFile);
  assertEquals(loaded.targets.codex, "~/.agents/skills");

  await Deno.remove(tmpDir, { recursive: true });
});

Deno.test("addPlugin adds entry to config", () => {
  const config = defaultConfig();
  const updated = addPlugin(config, "test-plugin", {
    source: "~/test",
    targets: ["claude"],
  });

  assertEquals(updated.plugins["test-plugin"].source, "~/test");
  assertEquals(updated.plugins["test-plugin"].targets, ["claude"]);
  // Original is not mutated
  assertEquals(Object.keys(config.plugins).length, 0);
});

Deno.test("removePlugin removes entry from config", () => {
  const config = addPlugin(defaultConfig(), "test-plugin", {
    source: "~/test",
    targets: ["claude"],
  });

  const updated = removePlugin(config, "test-plugin");
  assertEquals(Object.keys(updated.plugins).length, 0);
  // Original is not mutated
  assertEquals(Object.keys(config.plugins).length, 1);
});
