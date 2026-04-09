import { assertEquals } from "@std/assert";
import {
  generateClaudeMarketplace,
  generateCodexMarketplace,
} from "./platform.ts";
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

Deno.test("generateCodexMarketplace writes marketplace.json for codex-targeted plugins", async () => {
  const tmpDir = await Deno.makeTempDir();
  const pluginADir = `${tmpDir}/plugin-a`;
  const marketplacePath = `${tmpDir}/.agents/plugins/marketplace.json`;
  await Deno.mkdir(`${pluginADir}/.codex-plugin`, { recursive: true });
  await Deno.writeTextFile(
    `${pluginADir}/.codex-plugin/plugin.json`,
    JSON.stringify({
      name: "plugin-a",
      interface: {
        category: "Developer Tools",
      },
    }),
  );

  const config: ZipsaConfig = {
    targets: { codex: "/tmp/codex-plugins" },
    plugins: {
      "plugin-a": { source: "https://github.com/test/plugin-a", targets: ["codex"] },
      "plugin-b": { source: "https://github.com/test/plugin-b", targets: ["claude"] },
    },
  };

  await generateCodexMarketplace(config, tmpDir, marketplacePath);

  const raw = await Deno.readTextFile(marketplacePath);
  const manifest = JSON.parse(raw);

  assertEquals(manifest.name, "zipsa");
  assertEquals(manifest.interface, { displayName: "Zipsa" });
  assertEquals(manifest.plugins.length, 1);
  assertEquals(manifest.plugins[0].name, "plugin-a");
  assertEquals(manifest.plugins[0].source, {
    source: "local",
    path: "./.codex/plugins/plugin-a",
  });
  assertEquals(manifest.plugins[0].policy, {
    installation: "AVAILABLE",
    authentication: "ON_INSTALL",
  });
  assertEquals(manifest.plugins[0].category, "Developer Tools");

  await Deno.remove(tmpDir, { recursive: true });
});

Deno.test("generateCodexMarketplace removes manifest when no codex plugins remain", async () => {
  const tmpDir = await Deno.makeTempDir();
  const marketplaceDir = `${tmpDir}/.agents/plugins`;
  const marketplacePath = `${marketplaceDir}/marketplace.json`;
  await Deno.mkdir(marketplaceDir, { recursive: true });
  await Deno.writeTextFile(marketplacePath, "{}\n");

  const config: ZipsaConfig = {
    targets: { codex: "/tmp/codex-plugins" },
    plugins: {},
  };

  await generateCodexMarketplace(config, tmpDir, marketplacePath);

  let exists = true;
  try {
    await Deno.stat(marketplacePath);
  } catch (error) {
    if (error instanceof Deno.errors.NotFound) {
      exists = false;
    } else {
      throw error;
    }
  }
  assertEquals(exists, false);

  await Deno.remove(tmpDir, { recursive: true });
});
