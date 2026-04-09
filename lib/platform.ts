import { codexMarketplaceFile, pluginsDir } from "./paths.ts";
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
        path: `./.codex/plugins/${name}`,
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

export async function runPostApplyHooks(config: ZipsaConfig): Promise<void> {
  const activeTargets = new Set(
    Object.values(config.plugins).flatMap((entry) => entry.targets),
  );
  if (activeTargets.has("claude")) {
    await generateClaudeMarketplace(config);
  }
  if (activeTargets.has("codex")) {
    await generateCodexMarketplace(config);
    return;
  }

  await removeFileIfExists(codexMarketplaceFile());
}
