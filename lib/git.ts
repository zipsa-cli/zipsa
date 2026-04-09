export async function gitClone(url: string, dest: string): Promise<void> {
  const cmd = new Deno.Command("git", {
    args: ["clone", url, dest],
    stdout: "piped",
    stderr: "piped",
  });
  const { success, stderr } = await cmd.output();
  if (!success) {
    const msg = new TextDecoder().decode(stderr);
    throw new Error(
      `Error: Failed to clone ${url}. Check the repository URL and your network connection.\n${msg}`,
    );
  }
}

export async function gitPull(dir: string): Promise<void> {
  const cmd = new Deno.Command("git", {
    args: ["pull"],
    cwd: dir,
    stdout: "piped",
    stderr: "piped",
  });
  const { success, stderr } = await cmd.output();
  if (!success) {
    const msg = new TextDecoder().decode(stderr);
    throw new Error(`Error: Failed to pull in ${dir}.\n${msg}`);
  }
}

export async function gitDiff(dir: string): Promise<string> {
  const cmd = new Deno.Command("git", {
    args: ["diff", "HEAD"],
    cwd: dir,
    stdout: "piped",
    stderr: "piped",
  });
  const { success, stdout, stderr } = await cmd.output();
  if (!success) {
    const msg = new TextDecoder().decode(stderr);
    throw new Error(`Error: Failed to get diff in ${dir}.\n${msg}`);
  }
  return new TextDecoder().decode(stdout);
}

export async function gitRevParseShort(dir: string): Promise<string> {
  const cmd = new Deno.Command("git", {
    args: ["rev-parse", "--short", "HEAD"],
    cwd: dir,
    stdout: "piped",
    stderr: "piped",
  });
  const { success, stdout } = await cmd.output();
  if (!success) return "unknown";
  return new TextDecoder().decode(stdout).trim();
}

export async function gitStatus(dir: string): Promise<string> {
  const cmd = new Deno.Command("git", {
    args: ["status", "--porcelain"],
    cwd: dir,
    stdout: "piped",
    stderr: "piped",
  });
  const { success, stdout } = await cmd.output();
  if (!success) return "unknown";
  const output = new TextDecoder().decode(stdout).trim();
  return output === "" ? "clean" : "dirty";
}
