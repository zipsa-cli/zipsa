import { expandHome } from "./paths.ts";

export async function createSymlink(
  source: string,
  targetDir: string,
  name: string,
): Promise<void> {
  const expandedTarget = expandHome(targetDir);
  const linkPath = `${expandedTarget}/${name}`;

  await Deno.mkdir(expandedTarget, { recursive: true });

  try {
    await Deno.lstat(linkPath);
    await Deno.remove(linkPath, { recursive: true });
  } catch (error) {
    if (!(error instanceof Deno.errors.NotFound)) throw error;
  }

  await Deno.symlink(source, linkPath);
}

export async function removeSymlink(
  targetDir: string,
  name: string,
): Promise<void> {
  const expandedTarget = expandHome(targetDir);
  const linkPath = `${expandedTarget}/${name}`;

  try {
    await Deno.remove(linkPath);
  } catch (error) {
    if (!(error instanceof Deno.errors.NotFound)) throw error;
  }
}

export async function checkSymlink(
  targetDir: string,
  name: string,
): Promise<boolean> {
  const expandedTarget = expandHome(targetDir);
  const linkPath = `${expandedTarget}/${name}`;

  try {
    const stat = await Deno.lstat(linkPath);
    return stat.isSymlink;
  } catch {
    return false;
  }
}
