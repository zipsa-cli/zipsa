import { loadConfig } from "../lib/config.ts";
import { gitDiff } from "../lib/git.ts";
import { pluginDir, resolveSourceType } from "../lib/paths.ts";

export async function runDiff(name: string): Promise<void> {
  const config = await loadConfig();

  const entry = config.plugins[name];
  if (!entry) {
    console.error(`Error: Plugin '${name}' not found in config.`);
    Deno.exit(1);
  }

  const sourceType = resolveSourceType(entry.source);
  if (sourceType === "local") {
    console.log("Local plugins reflect changes in real time. No diff available.");
    return;
  }

  const diff = await gitDiff(pluginDir(name));
  if (diff === "") {
    console.log(`${name}: no local changes`);
  } else {
    console.log(diff);
  }
}
