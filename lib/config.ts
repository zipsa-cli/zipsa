import { parse, stringify } from "@std/yaml";
import { configFile } from "./paths.ts";
import type { PluginEntry, ZipsaConfig } from "./types.ts";

function normalizeTargets(targets: Record<string, string> = {}): Record<string, string> {
  const normalized = { ...targets };

  // Codex native skill discovery reads ~/.agents/skills via symlinks.
  if (normalized.codex === "~/.codex/plugins" || normalized.codex === "~/plugins") {
    normalized.codex = "~/.agents/skills";
  }

  return normalized;
}

export function defaultConfig(): ZipsaConfig {
  return {
    targets: {
      claude: "~/.claude/plugins",
      codex: "~/.agents/skills",
      cursor: "~/.cursor/plugins",
    },
    plugins: {},
  };
}

export async function loadConfig(
  path: string = configFile(),
): Promise<ZipsaConfig> {
  try {
    const text = await Deno.readTextFile(path);
    const data = parse(text) as ZipsaConfig;
    return {
      targets: normalizeTargets(data.targets),
      plugins: data.plugins ?? {},
    };
  } catch (error) {
    if (error instanceof Deno.errors.NotFound) {
      throw new Error("Error: zipsa is not initialized. Run 'zipsa setup' first.");
    }
    throw error;
  }
}

export async function saveConfig(
  config: ZipsaConfig,
  path: string = configFile(),
): Promise<void> {
  const text = stringify(config as unknown as Record<string, unknown>);
  await Deno.writeTextFile(path, text);
}

export function addPlugin(
  config: ZipsaConfig,
  name: string,
  entry: PluginEntry,
): ZipsaConfig {
  return {
    ...config,
    plugins: { ...config.plugins, [name]: entry },
  };
}

export function removePlugin(
  config: ZipsaConfig,
  name: string,
): ZipsaConfig {
  const { [name]: _, ...rest } = config.plugins;
  return { ...config, plugins: rest };
}
