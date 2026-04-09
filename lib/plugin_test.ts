import { assertEquals } from "@std/assert";
import { applyPlugin, resolvePlugin, unapplyPlugin } from "./plugin.ts";
import { checkSymlink } from "./symlink.ts";
import type { ZipsaConfig } from "./types.ts";

function testConfig(targetDir: string): ZipsaConfig {
  return {
    targets: { claude: targetDir },
    plugins: {
      "test-plugin": {
        source: "https://github.com/test/test-plugin",
        targets: ["claude"],
      },
    },
  };
}

Deno.test("resolvePlugin resolves target paths", () => {
  const config = testConfig("/tmp/test-targets");
  const entry = config.plugins["test-plugin"];
  const resolved = resolvePlugin("test-plugin", entry, config);

  assertEquals(resolved.name, "test-plugin");
  assertEquals(resolved.sourceType, "remote");
  assertEquals(resolved.resolvedTargetPaths.claude, "/tmp/test-targets");
});

Deno.test("resolvePlugin skips undefined targets", () => {
  const config: ZipsaConfig = {
    targets: { claude: "/tmp/claude" },
    plugins: {
      "test": {
        source: "https://example.com/test",
        targets: ["claude", "nonexistent"],
      },
    },
  };
  const resolved = resolvePlugin("test", config.plugins["test"], config);
  assertEquals(Object.keys(resolved.resolvedTargetPaths).length, 1);
  assertEquals(resolved.resolvedTargetPaths.claude, "/tmp/claude");
});

Deno.test("applyPlugin creates symlinks to targets", async () => {
  const sourceDir = await Deno.makeTempDir();
  const targetDir = await Deno.makeTempDir();

  await Deno.mkdir(`${sourceDir}/skills`, { recursive: true });
  await Deno.writeTextFile(`${sourceDir}/skills/test.txt`, "hello");

  await applyPlugin({
    name: "my-plugin",
    source: "https://example.com/my-plugin",
    sourceType: "remote",
    pluginDir: sourceDir,
    resolvedTargetPaths: { codex: targetDir },
  });

  assertEquals(await checkSymlink(targetDir, "my-plugin"), true);

  const content = await Deno.readTextFile(`${targetDir}/my-plugin/test.txt`);
  assertEquals(content, "hello");

  await Deno.remove(sourceDir, { recursive: true });
  await Deno.remove(targetDir, { recursive: true });
});

Deno.test("unapplyPlugin removes symlinks from targets", async () => {
  const sourceDir = await Deno.makeTempDir();
  const targetDir = await Deno.makeTempDir();

  // First apply
  await applyPlugin({
    name: "my-plugin",
    source: "~/test",
    sourceType: "local",
    pluginDir: sourceDir,
    resolvedTargetPaths: { claude: targetDir },
  });
  assertEquals(await checkSymlink(targetDir, "my-plugin"), true);

  // Then unapply
  const config: ZipsaConfig = {
    targets: { claude: targetDir },
    plugins: {
      "my-plugin": { source: "~/test", targets: ["claude"] },
    },
  };
  await unapplyPlugin("my-plugin", config.plugins["my-plugin"], config);
  assertEquals(await checkSymlink(targetDir, "my-plugin"), false);

  await Deno.remove(sourceDir, { recursive: true });
  await Deno.remove(targetDir, { recursive: true });
});
