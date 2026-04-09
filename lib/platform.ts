import {
  claudeCachePluginDir,
  claudeInstalledPluginsFile,
  codexMarketplaceFile,
  pluginsDir,
} from "./paths.ts";
import type { ZipsaConfig } from "./types.ts";

interface MarketplacePlugin {
  name: string;
  source: string;
  description?: string;
  version?: string;
}

interface MarketplaceManifest {
  name: string;
  owner: { name: string };
  plugins: MarketplacePlugin[];
}

interface CodexPluginMeta {
  interface?: {
    category?: string;
  };
}

interface CodexMarketplacePlugin {
  name: string;
  source: {
    source: "local";
    path: string;
  };
  policy: {
    installation: "AVAILABLE";
    authentication: "ON_INSTALL";
  };
  category: string;
}

interface CodexMarketplaceManifest {
  name: string;
  interface: {
    displayName: string;
  };
  plugins: CodexMarketplacePlugin[];
}

async function readClaudePluginJson(
  pluginPath: string,
): Promise<{ description?: string; version?: string } | null> {
  try {
    const raw = await Deno.readTextFile(`${pluginPath}/.claude-plugin/plugin.json`);
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function readCodexPluginJson(
  pluginPath: string,
): Promise<CodexPluginMeta | null> {
  try {
    const raw = await Deno.readTextFile(`${pluginPath}/.codex-plugin/plugin.json`);
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function removeFileIfExists(path: string): Promise<void> {
  try {
    await Deno.remove(path);
  } catch (error) {
    if (!(error instanceof Deno.errors.NotFound)) throw error;
  }
}

export async function generateClaudeMarketplace(
  config: ZipsaConfig,
  baseDir?: string,
): Promise<void> {
  const base = baseDir ?? pluginsDir();
  const plugins: MarketplacePlugin[] = [];

  for (const [name, entry] of Object.entries(config.plugins)) {
    if (!entry.targets.includes("claude")) continue;

    const meta = await readClaudePluginJson(`${base}/${name}`);
    const plugin: MarketplacePlugin = {
      name,
      source: `./${name}`,
    };
    if (meta?.description) plugin.description = meta.description;
    if (meta?.version) plugin.version = meta.version;
    plugins.push(plugin);
  }

  const manifest: MarketplaceManifest = {
    name: "zipsa",
    owner: { name: "zipsa" },
    plugins,
  };

  const dir = `${base}/.claude-plugin`;
  await Deno.mkdir(dir, { recursive: true });
  await Deno.writeTextFile(
    `${dir}/marketplace.json`,
    JSON.stringify(manifest, null, 2) + "\n",
  );
}

export async function generateCodexMarketplace(
  config: ZipsaConfig,
  pluginBaseDir: string = pluginsDir(),
  marketplacePath: string = codexMarketplaceFile(),
): Promise<void> {
  const plugins: CodexMarketplacePlugin[] = [];

  for (const [name, entry] of Object.entries(config.plugins)) {
    if (!entry.targets.includes("codex")) continue;

    const meta = await readCodexPluginJson(`${pluginBaseDir}/${name}`);
    plugins.push({
      name,
      source: {
        source: "local",
        path: `./plugins/${name}`,
      },
      policy: {
        installation: "AVAILABLE",
        authentication: "ON_INSTALL",
      },
      category: meta?.interface?.category ?? "Productivity",
    });
  }

  if (plugins.length === 0) {
    await removeFileIfExists(marketplacePath);
    return;
  }

  const marketplaceDir = marketplacePath.replace(/\/marketplace\.json$/, "");
  await Deno.mkdir(marketplaceDir, { recursive: true });

  const manifest: CodexMarketplaceManifest = {
    name: "zipsa",
    interface: {
      displayName: "Zipsa",
    },
    plugins,
  };

  await Deno.writeTextFile(
    marketplacePath,
    JSON.stringify(manifest, null, 2) + "\n",
  );
}

async function readClaudePluginVersion(pluginPath: string): Promise<string> {
  try {
    const raw = await Deno.readTextFile(`${pluginPath}/.claude-plugin/plugin.json`);
    const meta = JSON.parse(raw);
    return meta.version ?? "0.0.0";
  } catch {
    return "0.0.0";
  }
}

async function copyDirRecursive(src: string, dest: string): Promise<void> {
  await Deno.mkdir(dest, { recursive: true });
  for await (const entry of Deno.readDir(src)) {
    const srcPath = `${src}/${entry.name}`;
    const destPath = `${dest}/${entry.name}`;
    if (entry.name === ".git") continue;
    if (entry.isDirectory) {
      await copyDirRecursive(srcPath, destPath);
    } else if (entry.isSymlink) {
      const target = await Deno.readLink(srcPath);
      try { await Deno.remove(destPath); } catch { /* ignore */ }
      await Deno.symlink(target, destPath);
    } else {
      await Deno.copyFile(srcPath, destPath);
    }
  }
  // Remove files in dest that no longer exist in src
  for await (const entry of Deno.readDir(dest)) {
    if (entry.name === ".git") continue;
    const srcPath = `${src}/${entry.name}`;
    try {
      await Deno.stat(srcPath);
    } catch {
      await Deno.remove(`${dest}/${entry.name}`, { recursive: true });
    }
  }
}

async function updateInstalledPluginsTimestamp(
  pluginName: string,
  version: string,
  cachePath: string,
): Promise<void> {
  const filePath = claudeInstalledPluginsFile();
  let data: Record<string, unknown> = { version: 2, plugins: {} };
  try {
    const raw = await Deno.readTextFile(filePath);
    data = JSON.parse(raw);
  } catch { /* file may not exist */ }

  const plugins = (data.plugins ?? {}) as Record<string, unknown[]>;
  const key = `${pluginName}@zipsa`;
  const now = new Date().toISOString();

  const existing = (plugins[key] as Array<Record<string, unknown>> | undefined)?.[0];
  if (existing) {
    existing.lastUpdated = now;
    existing.installPath = cachePath;
    existing.version = version;
  } else {
    plugins[key] = [{
      scope: "user",
      installPath: cachePath,
      version,
      installedAt: now,
      lastUpdated: now,
    }];
  }

  data.plugins = plugins;
  await Deno.writeTextFile(filePath, JSON.stringify(data, null, 2) + "\n");
}

export async function syncClaudeCache(
  config: ZipsaConfig,
  pluginName?: string,
): Promise<void> {
  const base = pluginsDir();
  const names = pluginName
    ? [pluginName]
    : Object.keys(config.plugins).filter((n) =>
      config.plugins[n].targets.includes("claude")
    );

  for (const name of names) {
    const entry = config.plugins[name];
    if (!entry?.targets.includes("claude")) continue;

    const pluginPath = `${base}/${name}`;
    const version = await readClaudePluginVersion(pluginPath);
    const cachePath = claudeCachePluginDir(name, version);

    await copyDirRecursive(pluginPath, cachePath);
    await updateInstalledPluginsTimestamp(name, version, cachePath);
    console.log(`${name}: synced to Claude cache (v${version})`);
  }
}

export async function runPostApplyHooks(config: ZipsaConfig): Promise<void> {
  const activeTargets = new Set(
    Object.values(config.plugins).flatMap((entry) => entry.targets),
  );
  if (activeTargets.has("claude")) {
    await generateClaudeMarketplace(config);
    await syncClaudeCache(config);
  }

  await removeFileIfExists(codexMarketplaceFile());
}
