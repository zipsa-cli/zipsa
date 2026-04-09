# Zipsa CLI — Design Spec

## Context

Zipsa ("집사", butler) is a CLI tool for managing AI agent plugins with version control,
applying them seamlessly across multiple agent paths. It applies Chezmoi's dotfiles management
philosophy to AI agent plugin management.

The project is a Deno + TypeScript CLI using Optique for argument parsing and @std/yaml for
config handling.

## Directory Layout

```
~/.config/zipsa/zipsa.yaml        # Configuration (XDG standard)
~/.zipsa/plugins/<name>/          # Plugin storage (clones or symlinks)
~/<agent>/plugins/<name>          # Symlinks into agent plugin dirs
```

## zipsa.yaml Schema

```yaml
targets:
  claude: ~/.claude/plugins
  codex: ~/.codex/plugins
  cursor: ~/.cursor/plugins

plugins:
  superpowers:
    source: https://github.com/obra/superpowers
    targets: [claude, codex, cursor]
  helloworld:
    source: ~/personal/helloworld
    targets: [claude]
```

## Source Type Detection

- `https://` prefix → Remote (git clone into `~/.zipsa/plugins/<name>/`)
- Everything else (`~/`, `./`, `/`) → Local (symlink at `~/.zipsa/plugins/<name>`)

## Commands

| Command | Description |
|---|---|
| `zipsa setup` | Create config dirs + default zipsa.yaml |
| `zipsa init <name>` | Scaffold new plugin project in `./<name>/` |
| `zipsa install <source>` | Clone/symlink plugin, add to yaml, apply |
| `zipsa apply .` | Apply current plugin (infer from cwd) |
| `zipsa apply --all` | Apply all plugins from config |
| `zipsa sync [name]` | Git pull remote plugins, then apply |
| `zipsa remove <name>` | Remove symlinks, delete plugin, remove from yaml |
| `zipsa status` | Show status of all plugins |
| `zipsa diff <name>` | Show git diff for remote plugin |
| `zipsa list` | List all installed plugins |

### zipsa setup

- Create `~/.config/zipsa/` directory
- Write default `zipsa.yaml` with standard targets (claude, codex, cursor) and empty plugins
- Create `~/.zipsa/plugins/` directory

### zipsa init \<name\>

Scaffold in `./<name>/`:
```
<name>/
  .claude-plugin/
    plugin.json       # { "name": "<name>" }
  skills/
  commands/
  agents/
  README.md
```

### zipsa install \<source\>

1. Derive plugin name from source (last path segment, strip `.git`)
2. If remote: `git clone <source> ~/.zipsa/plugins/<name>/`
3. If local: `symlink ~/.zipsa/plugins/<name> → <expanded source path>`
4. Add entry to `zipsa.yaml` with all defined targets
5. Run apply for this plugin

### zipsa apply

Two modes:
- `apply .`: Must be inside `~/.zipsa/plugins/<name>/` or subdirectory. Infer plugin name from path.
- `apply --all`: Iterate all plugins in `zipsa.yaml`.

For each plugin+target: create symlink `<target_path>/<plugin_name> → ~/.zipsa/plugins/<plugin_name>`

### zipsa sync [name]

- If name omitted: all plugins
- Remote: `git pull` in plugin dir
- Local: skip (symlinks reflect changes in real time)
- Symlinks already point to `~/.zipsa/plugins/`, so no re-apply needed after pull

### zipsa remove \<name\>

1. Remove symlinks from all target paths
2. Remote: delete `~/.zipsa/plugins/<name>/` directory
3. Local: delete `~/.zipsa/plugins/<name>` symlink (original preserved)
4. Remove entry from `zipsa.yaml`

### zipsa status

For each plugin:
- Remote: check git upstream for available updates
- Local: validate symlink target exists
- Validate symlinks exist in each target path

### zipsa diff \<name\>

- Remote: `git diff` in plugin dir (local changes vs HEAD)
- Local: print "Local plugins reflect changes in real time"

### zipsa list

Print table: name, source, type (remote/local), targets, current commit (remote only)

## Error Handling

| Situation | Message |
|---|---|
| `apply .` outside plugin dir | `Error: 'zipsa apply .' must be run inside a plugin directory (~/.zipsa/plugins/<name>)` |
| No zipsa.yaml | `Error: zipsa is not initialized. Run 'zipsa setup' first.` |
| Git clone failed | `Error: Failed to clone <source>. Check the repository URL and your network connection.` |
| Local path missing | `Error: Local path does not exist: <path>` |
| Target path missing | `Error: Target path does not exist: <path>. Check your zipsa.yaml targets.` |

## Architecture

```
main.ts                 # Optique parser definitions + async dispatch
main_test.ts            # Parser unit tests
lib/
  types.ts              # ZipsaConfig, PluginEntry, SourceType, ResolvedPlugin, PluginStatus
  paths.ts              # Path constants, expandHome(), resolveSourceType(), derivePluginName()
  config.ts             # loadConfig(), saveConfig(), addPlugin(), removePlugin(), defaultConfig()
  git.ts                # gitClone(), gitPull(), gitDiff(), gitStatus() via Deno.Command
  symlink.ts            # createSymlink(), removeSymlink(), checkSymlink()
  plugin.ts             # installPlugin(), removePlugin(), resolvePlugin(), inferPluginFromCwd()
  scaffold.ts           # scaffoldPlugin() — creates init template
commands/
  setup.ts              # runSetup()
  init.ts               # runInit(name)
  install.ts            # runInstall(source)
  apply.ts              # runApply({ all, dot })
  sync.ts               # runSync(name?)
  remove.ts             # runRemove(name)
  status.ts             # runStatus()
  diff.ts               # runDiff(name)
  list.ts               # runList()
```

### Dependency Flow

```
main.ts → commands/* → lib/*
lib/plugin.ts → lib/config.ts, lib/git.ts, lib/symlink.ts, lib/paths.ts
lib/config.ts → lib/paths.ts, lib/types.ts, @std/yaml
lib/symlink.ts → lib/paths.ts
lib/git.ts → (nothing, uses Deno.Command)
lib/paths.ts → (nothing)
lib/scaffold.ts → (nothing)
```

`lib/` never imports from `commands/`. `main.ts` imports only from `commands/` and Optique.

### Key Types

```typescript
type SourceType = "remote" | "local";

interface PluginEntry {
  source: string;
  targets: string[];
}

interface ZipsaConfig {
  targets: Record<string, string>;
  plugins: Record<string, PluginEntry>;
}

interface ResolvedPlugin {
  name: string;
  source: string;
  sourceType: SourceType;
  pluginDir: string;
  resolvedTargetPaths: Record<string, string>;
}

interface PluginStatus {
  name: string;
  sourceType: SourceType;
  installed: boolean;
  linked: Record<string, boolean>;
  gitStatus?: string;
}
```

### Deno Permissions

Compile command needs: `--allow-read --allow-write --allow-run --allow-env`

## Verification

1. `deno test` — all parser and lib module tests pass
2. `zipsa setup` — creates dirs and default yaml
3. `zipsa init test-plugin` — scaffolds directory structure
4. `zipsa install ~/some/local/path` — creates symlink chain, updates yaml
5. `zipsa install https://github.com/obra/superpowers` — clones repo, updates yaml, applies
6. `zipsa list` — shows both plugins
7. `zipsa status` — validates all symlinks
8. `zipsa remove test-plugin` — cleans up everything
