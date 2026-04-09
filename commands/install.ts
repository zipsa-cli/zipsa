import { loadConfig } from "../lib/config.ts";
import { derivePluginName, resolveSourceType } from "../lib/paths.ts";
import { installPlugin } from "../lib/plugin.ts";

export async function runInstall(source: string): Promise<void> {
  const config = await loadConfig();
  const name = derivePluginName(source);
  const sourceType = resolveSourceType(source);

  console.log(`Installing ${name} (${sourceType})...`);

  const resolved = await installPlugin(source, config);

  console.log(`Installed ${name} → ${resolved.pluginDir}`);
  for (const [target, path] of Object.entries(resolved.resolvedTargetPaths)) {
    console.log(`  Applied to ${target}: ${path}/${name}`);
  }
}
