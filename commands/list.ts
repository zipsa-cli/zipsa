import { loadConfig } from "../lib/config.ts";
import { gitRevParseShort } from "../lib/git.ts";
import { pluginDir, resolveSourceType } from "../lib/paths.ts";

export async function runList(): Promise<void> {
  const config = await loadConfig();

  const names = Object.keys(config.plugins);
  if (names.length === 0) {
    console.log("No plugins configured.");
    return;
  }

  for (const name of names) {
    const entry = config.plugins[name];
    const sourceType = resolveSourceType(entry.source);
    const targets = entry.targets.join(", ");

    let version = "";
    if (sourceType === "remote") {
      try {
        version = await gitRevParseShort(pluginDir(name));
      } catch {
        version = "not installed";
      }
    }

    const versionStr = version ? ` (${version})` : "";
    console.log(`${name} [${sourceType}] → ${targets}${versionStr}`);
    console.log(`  ${entry.source}`);
  }
}
