import { loadConfig, removePlugin, saveConfig } from "../lib/config.ts";
import { expandHome, pluginDir, resolveSourceType } from "../lib/paths.ts";
import { runPostApplyHooks } from "../lib/platform.ts";
import { unapplyPlugin } from "../lib/plugin.ts";

export async function runRemove(name: string): Promise<void> {
  const config = await loadConfig();

  const entry = config.plugins[name];
  if (!entry) {
    console.error(`Error: Plugin '${name}' not found in config.`);
    Deno.exit(1);
  }

  // Remove symlinks from target paths
  await unapplyPlugin(name, entry, config);

  // Remove plugin from ~/.zipsa/plugins/
  const dir = pluginDir(name);
  const sourceType = resolveSourceType(entry.source);

  try {
    if (sourceType === "remote") {
      await Deno.remove(dir, { recursive: true });
    } else {
      await Deno.remove(dir);
    }
    console.log(`Removed ${dir}`);
  } catch (error) {
    if (!(error instanceof Deno.errors.NotFound)) {
      throw error;
    }
  }

  // Remove from config
  const updated = removePlugin(config, name);
  await saveConfig(updated);
  await runPostApplyHooks(updated);

  console.log(`Removed plugin '${name}'`);
  for (const target of entry.targets) {
    const targetPath = config.targets[target];
    if (targetPath) {
      console.log(`  Unlinked from ${target}: ${expandHome(targetPath)}/${name}`);
    }
  }
}
