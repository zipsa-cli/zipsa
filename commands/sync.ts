import { loadConfig } from "../lib/config.ts";
import { gitPull } from "../lib/git.ts";
import { pluginDir, resolveSourceType } from "../lib/paths.ts";
import { syncClaudeCache } from "../lib/platform.ts";

export async function runSync(name: string): Promise<void> {
  const config = await loadConfig();

  const pluginNames = name
    ? [name]
    : Object.keys(config.plugins);

  if (pluginNames.length === 0) {
    console.log("No plugins configured.");
    return;
  }

  for (const pluginName of pluginNames) {
    const entry = config.plugins[pluginName];
    if (!entry) {
      console.error(`Error: Plugin '${pluginName}' not found in config.`);
      continue;
    }

    const sourceType = resolveSourceType(entry.source);
    if (sourceType === "remote") {
      console.log(`${pluginName}: pulling updates...`);
      try {
        await gitPull(pluginDir(pluginName));
        console.log(`${pluginName}: updated`);
      } catch (error) {
        console.error(`${pluginName}: ${(error as Error).message}`);
      }
    }

    // Sync to Claude cache for all plugin types
    if (entry.targets.includes("claude")) {
      try {
        await syncClaudeCache(config, pluginName);
      } catch (error) {
        console.error(`${pluginName}: cache sync failed: ${(error as Error).message}`);
      }
    }
  }
}
