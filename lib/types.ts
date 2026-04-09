export type SourceType = "remote" | "local";

export interface PluginEntry {
  source: string;
  targets: string[];
}

export interface ZipsaConfig {
  targets: Record<string, string>;
  plugins: Record<string, PluginEntry>;
}

export interface ResolvedPlugin {
  name: string;
  source: string;
  sourceType: SourceType;
  pluginDir: string;
  resolvedTargetPaths: Record<string, string>;
}

export interface PluginStatus {
  name: string;
  sourceType: SourceType;
  installed: boolean;
  linked: Record<string, boolean>;
  gitStatus?: string;
}
