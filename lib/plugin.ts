import { addPlugin, loadConfig, saveConfig } from "./config.ts";
import { gitClone } from "./git.ts";
import { derivePluginName, expandHome, normalizeLocalPath, pluginDir, pluginsDir, resolveSourceType } from "./paths.ts";
import { createSymlink, removeSymlink } from "./symlink.ts";
import type { PluginEntry, ResolvedPlugin, ZipsaConfig } from "./types.ts";

export function resolvePlugin(
  name: string,
  entry: PluginEntry,
  config: ZipsaConfig,
): ResolvedPlugin {
  const resolvedTargetPaths: Record<string, string> = {};
  for (const target of entry.targets) {
    const targetPath = config.targets[target];
    if (targetPath) {
      resolvedTargetPaths[target] = expandHome(targetPath);
    }
  }
  return {
    name,
    source: entry.source,
    sourceType: resolveSourceType(entry.source),
    pluginDir: pluginDir(name),
    resolvedTargetPaths,
  };
}

export async function installPlugin(
  source: string,
  config: ZipsaConfig,
  configPath?: string,
): Promise<ResolvedPlugin> {
  const name = derivePluginName(source);
  const sourceType = resolveSourceType(source);
  const dest = pluginDir(name);

  await Deno.mkdir(pluginsDir(), { recursive: true });

  if (sourceType === "remote") {
    await gitClone(source, dest);
  } else {
    const normalizedSource = normalizeLocalPath(source);
    const expandedSource = expandHome(normalizedSource);
    try {
      await Deno.stat(expandedSource);
    } catch {
      throw new Error(`Error: Local path does not exist: ${normalizedSource}`);
    }
    await Deno.symlink(expandedSource, dest);
    source = normalizedSource;
  }

  const allTargets = Object.keys(config.targets);
  const entry: PluginEntry = { source, targets: allTargets };
  const updated = addPlugin(config, name, entry);
  await saveConfig(updated, configPath);

  const resolved = resolvePlugin(name, entry, updated);
  await applyPlugin(resolved);

  return resolved;
}

export async function applyPlugin(resolved: ResolvedPlugin): Promise<void> {
  for (const [_target, targetPath] of Object.entries(resolved.resolvedTargetPaths)) {
    await createSymlink(resolved.pluginDir, targetPath, resolved.name);
  }
}

export async function unapplyPlugin(
  name: string,
  entry: PluginEntry,
  config: ZipsaConfig,
): Promise<void> {
  for (const target of entry.targets) {
    const targetPath = config.targets[target];
    if (targetPath) {
      await removeSymlink(expandHome(targetPath), name);
    }
  }
}

export function inferPluginFromCwd(config: ZipsaConfig): { name: string; entry: PluginEntry } | null {
  const cwd = Deno.cwd();
  const base = pluginsDir();

  if (!cwd.startsWith(base)) return null;

  const relative = cwd.slice(base.length + 1);
  const name = relative.split("/")[0];
  if (!name) return null;

  const entry = config.plugins[name];
  if (!entry) return null;

  return { name, entry };
}
