export async function scaffoldPlugin(name: string, baseDir: string): Promise<void> {
  const dir = `${baseDir}/${name}`;

  await Deno.mkdir(`${dir}/.claude-plugin`, { recursive: true });
  await Deno.mkdir(`${dir}/.codex-plugin`, { recursive: true });
  await Deno.mkdir(`${dir}/skills`, { recursive: true });
  await Deno.mkdir(`${dir}/commands`, { recursive: true });
  await Deno.mkdir(`${dir}/agents`, { recursive: true });

  await Deno.writeTextFile(
    `${dir}/.claude-plugin/plugin.json`,
    JSON.stringify({ name }, null, 2) + "\n",
  );

  await Deno.writeTextFile(
    `${dir}/.codex-plugin/plugin.json`,
    JSON.stringify({
      name,
      version: "0.1.0",
      description: `TODO: Describe ${name}`,
      author: {
        name: "TODO: Author Name",
        email: "TODO: author@example.com",
        url: "TODO: https://github.com/author",
      },
      homepage: "TODO: https://docs.example.com/plugin",
      repository: "TODO: https://github.com/author/plugin",
      license: "TODO: MIT",
      keywords: ["TODO: keyword"],
      skills: "./skills/",
      interface: {
        displayName: "TODO: Plugin Display Name",
        shortDescription: "TODO: Short description",
        longDescription: "TODO: Long description",
        developerName: "TODO: Developer Name",
        category: "Productivity",
        capabilities: ["Interactive"],
        websiteURL: "TODO: https://example.com",
        privacyPolicyURL: "TODO: https://example.com/privacy",
        termsOfServiceURL: "TODO: https://example.com/terms",
        defaultPrompt: [
          "TODO: Add starter prompt",
        ],
        brandColor: "#3B82F6",
      },
    }, null, 2) + "\n",
  );

  await Deno.writeTextFile(`${dir}/README.md`, `# ${name}\n`);
}
