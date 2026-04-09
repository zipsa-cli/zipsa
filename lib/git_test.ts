import { assertEquals, assertRejects } from "@std/assert";
import { gitClone, gitDiff, gitRevParseShort, gitStatus } from "./git.ts";

async function createTempRepo(): Promise<string> {
  const dir = await Deno.makeTempDir();
  const init = new Deno.Command("git", {
    args: ["init"],
    cwd: dir,
    stdout: "null",
    stderr: "null",
  });
  await init.output();

  const config1 = new Deno.Command("git", {
    args: ["config", "user.email", "test@test.com"],
    cwd: dir,
    stdout: "null",
    stderr: "null",
  });
  await config1.output();

  const config2 = new Deno.Command("git", {
    args: ["config", "user.name", "Test"],
    cwd: dir,
    stdout: "null",
    stderr: "null",
  });
  await config2.output();

  await Deno.writeTextFile(`${dir}/README.md`, "# Test");

  const add = new Deno.Command("git", {
    args: ["add", "."],
    cwd: dir,
    stdout: "null",
    stderr: "null",
  });
  await add.output();

  const commit = new Deno.Command("git", {
    args: ["commit", "-m", "initial"],
    cwd: dir,
    stdout: "null",
    stderr: "null",
  });
  await commit.output();

  return dir;
}

Deno.test("gitClone clones a local repo", async () => {
  const sourceDir = await createTempRepo();
  const destDir = await Deno.makeTempDir();
  const cloneDest = `${destDir}/cloned`;

  await gitClone(sourceDir, cloneDest);

  const stat = await Deno.stat(`${cloneDest}/README.md`);
  assertEquals(stat.isFile, true);

  await Deno.remove(sourceDir, { recursive: true });
  await Deno.remove(destDir, { recursive: true });
});

Deno.test("gitClone throws on invalid URL", async () => {
  const destDir = await Deno.makeTempDir();
  await assertRejects(
    () => gitClone("https://invalid.example.com/nonexistent.git", `${destDir}/fail`),
    Error,
    "Failed to clone",
  );
  await Deno.remove(destDir, { recursive: true });
});

Deno.test("gitStatus returns clean for clean repo", async () => {
  const dir = await createTempRepo();
  const status = await gitStatus(dir);
  assertEquals(status, "clean");
  await Deno.remove(dir, { recursive: true });
});

Deno.test("gitStatus returns dirty for modified repo", async () => {
  const dir = await createTempRepo();
  await Deno.writeTextFile(`${dir}/new-file.txt`, "changes");
  const status = await gitStatus(dir);
  assertEquals(status, "dirty");
  await Deno.remove(dir, { recursive: true });
});

Deno.test("gitDiff returns empty string for clean repo", async () => {
  const dir = await createTempRepo();
  const diff = await gitDiff(dir);
  assertEquals(diff, "");
  await Deno.remove(dir, { recursive: true });
});

Deno.test("gitRevParseShort returns a short hash", async () => {
  const dir = await createTempRepo();
  const hash = await gitRevParseShort(dir);
  assertEquals(hash.length >= 7, true);
  await Deno.remove(dir, { recursive: true });
});
