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
  for (const [target, targetPath] of Object.entries(resolved.resolvedTargetPaths)) {
    const source = target === "codex" ? `${resolved.pluginDir}/skills` : resolved.pluginDir;
    await createSymlink(source, targetPath, resolved.name);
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

  // Direct match: cwd is inside ~/.zipsa/plugins/<name>
  if (cwd.startsWith(base)) {
    const relative = cwd.slice(base.length + 1);
    const name = relative.split("/")[0];
    if (name && config.plugins[name]) {
      return { name, entry: config.plugins[name] };
    }
  }

  // Symlink match: cwd is the real local path registered as a plugin source
  for (const [name, entry] of Object.entries(config.plugins)) {
    if (resolveSourceType(entry.source) === "local") {
      const pluginPath = expandHome(entry.source);
      if (cwd === pluginPath || cwd.startsWith(pluginPath + "/")) {
        return { name, entry };
      }
    }
  }

  return null;
}
