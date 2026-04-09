export async function scaffoldPlugin(name: string, baseDir: string): Promise<void> {
  const dir = `${baseDir}/${name}`;

  await Deno.mkdir(`${dir}/.claude-plugin`, { recursive: true });
  await Deno.mkdir(`${dir}/skills`, { recursive: true });
  await Deno.mkdir(`${dir}/commands`, { recursive: true });
  await Deno.mkdir(`${dir}/agents`, { recursive: true });

  await Deno.writeTextFile(
    `${dir}/.claude-plugin/plugin.json`,
    JSON.stringify({ name }, null, 2) + "\n",
  );

  await Deno.writeTextFile(`${dir}/README.md`, `# ${name}\n`);
}
