import { loadConfig } from "../lib/config.ts";
import { runPostApplyHooks } from "../lib/platform.ts";
import { applyPlugin, inferPluginFromCwd, resolvePlugin } from "../lib/plugin.ts";

export async function runApply(options: {
  all: boolean;
  target: string;
}): Promise<void> {
  const config = await loadConfig();

  if (options.all) {
    const names = Object.keys(config.plugins);
    if (names.length === 0) {
      console.log("No plugins configured.");
      return;
    }

    for (const name of names) {
      const entry = config.plugins[name];
      const resolved = resolvePlugin(name, entry, config);
      await applyPlugin(resolved);
      console.log(`Applied ${name}`);
    }
    await runPostApplyHooks(config);
    console.log(`Applied ${names.length} plugin(s).`);
    return;
  }

  if (options.target === ".") {
    const found = inferPluginFromCwd(config);
    if (!found) {
      console.error(
        "Error: 'zipsa apply .' must be run inside a plugin directory (~/.zipsa/plugins/<name>)",
      );
      Deno.exit(1);
    }

    const resolved = resolvePlugin(found.name, found.entry, config);
    await applyPlugin(resolved);
    await runPostApplyHooks(config);
    console.log(`Applied ${found.name}`);
    return;
  }

  console.error("Usage: zipsa apply . | zipsa apply --all");
  Deno.exit(1);
}
