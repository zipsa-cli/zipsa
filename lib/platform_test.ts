import { assertEquals } from "@std/assert";
import { generateClaudeMarketplace } from "./platform.ts";
import type { ZipsaConfig } from "./types.ts";

Deno.test("generateClaudeMarketplace writes marketplace.json for claude-targeted plugins", async () => {
  const tmpDir = await Deno.makeTempDir();
  const pluginADir = `${tmpDir}/plugin-a`;
  await Deno.mkdir(`${pluginADir}/.claude-plugin`, { recursive: true });
  await Deno.writeTextFile(
    `${pluginADir}/.claude-plugin/plugin.json`,
    JSON.stringify({ name: "plugin-a", version: "1.0.0", description: "Plugin A" }),
  );

  const config: ZipsaConfig = {
    targets: { claude: "/tmp/claude-plugins", codex: "/tmp/codex-plugins" },
    plugins: {
      "plugin-a": { source: "https://github.com/test/plugin-a", targets: ["claude"] },
      "plugin-b": { source: "https://github.com/test/plugin-b", targets: ["codex"] },
    },
  };

  await generateClaudeMarketplace(config, tmpDir);

  const raw = await Deno.readTextFile(`${tmpDir}/.claude-plugin/marketplace.json`);
  const manifest = JSON.parse(raw);

  assertEquals(manifest.name, "zipsa");
  assertEquals(manifest.owner, { name: "zipsa" });
  assertEquals(manifest.plugins.length, 1);
  assertEquals(manifest.plugins[0].name, "plugin-a");
  assertEquals(manifest.plugins[0].source, "./plugin-a");
  assertEquals(manifest.plugins[0].version, "1.0.0");
  assertEquals(manifest.plugins[0].description, "Plugin A");

  await Deno.remove(tmpDir, { recursive: true });
});

Deno.test("generateClaudeMarketplace handles missing plugin.json gracefully", async () => {
  const tmpDir = await Deno.makeTempDir();
  const pluginPath = `${tmpDir}/bare-plugin`;
  await Deno.mkdir(pluginPath, { recursive: true });

  const config: ZipsaConfig = {
    targets: { claude: "/tmp/claude" },
    plugins: {
      "bare-plugin": { source: "~/dev/bare-plugin", targets: ["claude"] },
    },
  };

  await generateClaudeMarketplace(config, tmpDir);

  const raw = await Deno.readTextFile(`${tmpDir}/.claude-plugin/marketplace.json`);
  const manifest = JSON.parse(raw);

  assertEquals(manifest.plugins.length, 1);
  assertEquals(manifest.plugins[0].name, "bare-plugin");
  assertEquals(manifest.plugins[0].source, "./bare-plugin");
  assertEquals(manifest.plugins[0].description, undefined);
  assertEquals(manifest.plugins[0].version, undefined);

  await Deno.remove(tmpDir, { recursive: true });
});
