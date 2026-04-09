import { assertEquals } from "@std/assert";
import { scaffoldPlugin } from "./scaffold.ts";

Deno.test("scaffoldPlugin creates plugin directory structure", async () => {
  const tmpDir = await Deno.makeTempDir();

  await scaffoldPlugin("test-plugin", tmpDir);

  const dir = `${tmpDir}/test-plugin`;

  const claudePluginJson = JSON.parse(
    await Deno.readTextFile(`${dir}/.claude-plugin/plugin.json`),
  );
  assertEquals(claudePluginJson, { name: "test-plugin" });

  const codexPluginJson = JSON.parse(
    await Deno.readTextFile(`${dir}/.codex-plugin/plugin.json`),
  );
  assertEquals(codexPluginJson.name, "test-plugin");
  assertEquals(codexPluginJson.skills, "./skills/");
  assertEquals(codexPluginJson.interface.category, "Productivity");

  const readme = await Deno.readTextFile(`${dir}/README.md`);
  assertEquals(readme, "# test-plugin\n");

  const skillsStat = await Deno.stat(`${dir}/skills`);
  assertEquals(skillsStat.isDirectory, true);

  const commandsStat = await Deno.stat(`${dir}/commands`);
  assertEquals(commandsStat.isDirectory, true);

  const agentsStat = await Deno.stat(`${dir}/agents`);
  assertEquals(agentsStat.isDirectory, true);

  await Deno.remove(tmpDir, { recursive: true });
});
