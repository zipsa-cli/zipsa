import { assertEquals } from "@std/assert";
import { checkSymlink, createSymlink, removeSymlink } from "./symlink.ts";

Deno.test("createSymlink creates a symlink", async () => {
  const sourceDir = await Deno.makeTempDir();
  const targetDir = await Deno.makeTempDir();

  await Deno.writeTextFile(`${sourceDir}/test.txt`, "hello");
  await createSymlink(sourceDir, targetDir, "my-plugin");

  const stat = await Deno.lstat(`${targetDir}/my-plugin`);
  assertEquals(stat.isSymlink, true);

  const content = await Deno.readTextFile(`${targetDir}/my-plugin/test.txt`);
  assertEquals(content, "hello");

  await Deno.remove(sourceDir, { recursive: true });
  await Deno.remove(targetDir, { recursive: true });
});

Deno.test("createSymlink replaces existing symlink", async () => {
  const sourceDir1 = await Deno.makeTempDir();
  const sourceDir2 = await Deno.makeTempDir();
  const targetDir = await Deno.makeTempDir();

  await Deno.writeTextFile(`${sourceDir1}/file.txt`, "old");
  await Deno.writeTextFile(`${sourceDir2}/file.txt`, "new");

  await createSymlink(sourceDir1, targetDir, "plugin");
  await createSymlink(sourceDir2, targetDir, "plugin");

  const content = await Deno.readTextFile(`${targetDir}/plugin/file.txt`);
  assertEquals(content, "new");

  await Deno.remove(sourceDir1, { recursive: true });
  await Deno.remove(sourceDir2, { recursive: true });
  await Deno.remove(targetDir, { recursive: true });
});

Deno.test("removeSymlink removes existing symlink", async () => {
  const sourceDir = await Deno.makeTempDir();
  const targetDir = await Deno.makeTempDir();

  await createSymlink(sourceDir, targetDir, "plugin");
  await removeSymlink(targetDir, "plugin");

  const exists = await checkSymlink(targetDir, "plugin");
  assertEquals(exists, false);

  await Deno.remove(sourceDir, { recursive: true });
  await Deno.remove(targetDir, { recursive: true });
});

Deno.test("removeSymlink is no-op for nonexistent symlink", async () => {
  const targetDir = await Deno.makeTempDir();
  await removeSymlink(targetDir, "nonexistent");
  await Deno.remove(targetDir, { recursive: true });
});

Deno.test("checkSymlink returns true for existing symlink", async () => {
  const sourceDir = await Deno.makeTempDir();
  const targetDir = await Deno.makeTempDir();

  await createSymlink(sourceDir, targetDir, "plugin");
  assertEquals(await checkSymlink(targetDir, "plugin"), true);

  await Deno.remove(sourceDir, { recursive: true });
  await Deno.remove(targetDir, { recursive: true });
});

Deno.test("checkSymlink returns false for nonexistent path", async () => {
  const targetDir = await Deno.makeTempDir();
  assertEquals(await checkSymlink(targetDir, "nope"), false);
  await Deno.remove(targetDir, { recursive: true });
});
