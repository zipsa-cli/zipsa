import type { SourceType } from "./types.ts";

function home(): string {
  const h = Deno.env.get("HOME");
  if (!h) throw new Error("HOME environment variable is not set");
  return h;
}

export function expandHome(path: string): string {
  if (path.startsWith("~/")) {
    return home() + path.slice(1);
  }
  return path;
}

export function contractHome(path: string): string {
  const h = home();
  if (path.startsWith(h + "/")) {
    return "~" + path.slice(h.length);
  }
  return path;
}

export function normalizeLocalPath(path: string): string {
  const expanded = expandHome(path);
  const resolved = expanded.startsWith("/") ? expanded : Deno.cwd() + "/" + expanded;
  return contractHome(resolved);
}

export function configDir(): string {
  return `${home()}/.config/zipsa`;
}

export function configFile(): string {
  return `${configDir()}/zipsa.yaml`;
}

export function pluginsDir(): string {
  return `${home()}/.zipsa/plugins`;
}

export function pluginDir(name: string): string {
  return `${pluginsDir()}/${name}`;
}

export function claudeCacheBaseDir(): string {
  return `${home()}/.claude/plugins/cache/zipsa`;
}

export function claudeCachePluginDir(name: string, version: string): string {
  return `${claudeCacheBaseDir()}/${name}/${version}`;
}

export function claudeInstalledPluginsFile(): string {
  return `${home()}/.claude/plugins/installed_plugins.json`;
}

export function codexMarketplaceDir(): string {
  return `${home()}/.agents/plugins`;
}

export function codexMarketplaceFile(): string {
  return `${codexMarketplaceDir()}/marketplace.json`;
}

export function resolveSourceType(source: string): SourceType {
  return source.startsWith("https://") ? "remote" : "local";
}

export function derivePluginName(source: string): string {
  const cleaned = source.replace(/\/+$/, "").replace(/\.git$/, "");
  const lastSegment = cleaned.split("/").pop();
  if (!lastSegment) throw new Error(`Cannot derive plugin name from: ${source}`);
  return lastSegment;
}
