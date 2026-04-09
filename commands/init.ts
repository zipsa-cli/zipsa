import { scaffoldPlugin } from "../lib/scaffold.ts";

export async function runInit(name: string): Promise<void> {
  await scaffoldPlugin(name, Deno.cwd());
  console.log(`Scaffolded plugin project: ${name}/`);
  console.log(`  .claude-plugin/plugin.json`);
  console.log(`  .codex-plugin/plugin.json`);
  console.log(`  skills/`);
  console.log(`  commands/`);
  console.log(`  agents/`);
  console.log(`  README.md`);
}
