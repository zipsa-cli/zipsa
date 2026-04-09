import { loadConfig } from "../lib/config.ts";
import { gitRevParseShort, gitStatus } from "../lib/git.ts";
import { expandHome, pluginDir, resolveSourceType } from "../lib/paths.ts";
import { checkSymlink } from "../lib/symlink.ts";

export async function runStatus(): Promise<void> {
  const config = await loadConfig();

  const names = Object.keys(config.plugins);
  if (names.length === 0) {
    console.log("No plugins configured.");
    return;
  }

  for (const name of names) {
    const entry = config.plugins[name];
    const sourceType = resolveSourceType(entry.source);
    const dir = pluginDir(name);

    let installed = false;
    try {
      await Deno.stat(dir);
      installed = true;
    } catch {
      // not installed
    }

    console.log(`${name}:`);
    console.log(`  source: ${entry.source}`);
    console.log(`  type: ${sourceType}`);
    console.log(`  installed: ${installed ? "yes" : "no"}`);

    if (installed && sourceType === "remote") {
      const status = await gitStatus(dir);
      const commit = await gitRevParseShort(dir);
      console.log(`  git: ${status} (${commit})`);
    }

    if (installed && sourceType === "local") {
      try {
        const stat = await Deno.lstat(dir);
        if (stat.isSymlink) {
          const target = await Deno.readLink(dir);
          try {
            await Deno.stat(target);
            console.log(`  symlink: valid → ${target}`);
          } catch {
            console.log(`  symlink: broken → ${target}`);
          }
        }
      } catch {
        console.log(`  symlink: error`);
      }
    }

    for (const target of entry.targets) {
      const targetPath = config.targets[target];
      if (targetPath) {
        const linked = await checkSymlink(expandHome(targetPath), name);
        console.log(`  ${target}: ${linked ? "linked" : "not linked"}`);
      }
    }
  }
}
