import { pluginsDir } from "./paths.ts";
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

async function readPluginJson(
  pluginPath: string,
): Promise<{ description?: string; version?: string } | null> {
  try {
    const raw = await Deno.readTextFile(`${pluginPath}/.claude-plugin/plugin.json`);
    return JSON.parse(raw);
  } catch {
    return null;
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

    const meta = await readPluginJson(`${base}/${name}`);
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

export async function runPostApplyHooks(config: ZipsaConfig): Promise<void> {
  const activeTargets = new Set(
    Object.values(config.plugins).flatMap((entry) => entry.targets),
  );
  if (activeTargets.has("claude")) {
    await generateClaudeMarketplace(config);
  }
}
