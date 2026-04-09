import { assertEquals } from "@std/assert";
import {
  codexMarketplaceDir,
  codexMarketplaceFile,
  derivePluginName,
  expandHome,
  pluginDir,
  pluginsDir,
  resolveSourceType,
} from "./paths.ts";

Deno.test("expandHome replaces ~ with HOME", () => {
  const home = Deno.env.get("HOME")!;
  assertEquals(expandHome("~/foo/bar"), `${home}/foo/bar`);
});

Deno.test("expandHome leaves absolute paths unchanged", () => {
  assertEquals(expandHome("/usr/local/bin"), "/usr/local/bin");
});

Deno.test("expandHome leaves relative paths unchanged", () => {
  assertEquals(expandHome("./foo/bar"), "./foo/bar");
});

Deno.test("resolveSourceType detects remote URLs", () => {
  assertEquals(resolveSourceType("https://github.com/obra/superpowers"), "remote");
});

Deno.test("resolveSourceType detects local paths", () => {
  assertEquals(resolveSourceType("~/personal/helloworld"), "local");
  assertEquals(resolveSourceType("./local-plugin"), "local");
  assertEquals(resolveSourceType("/absolute/path"), "local");
});

Deno.test("derivePluginName extracts name from URL", () => {
  assertEquals(
    derivePluginName("https://github.com/obra/superpowers"),
    "superpowers",
  );
});

Deno.test("derivePluginName strips .git suffix", () => {
  assertEquals(
    derivePluginName("https://github.com/obra/superpowers.git"),
    "superpowers",
  );
});

Deno.test("derivePluginName strips trailing slashes", () => {
  assertEquals(
    derivePluginName("https://github.com/obra/superpowers/"),
    "superpowers",
  );
});

Deno.test("derivePluginName extracts name from local path", () => {
  assertEquals(derivePluginName("~/personal/helloworld"), "helloworld");
});

Deno.test("pluginsDir returns correct path", () => {
  const home = Deno.env.get("HOME")!;
  assertEquals(pluginsDir(), `${home}/.zipsa/plugins`);
});

Deno.test("pluginDir returns correct path", () => {
  const home = Deno.env.get("HOME")!;
  assertEquals(pluginDir("superpowers"), `${home}/.zipsa/plugins/superpowers`);
});

Deno.test("codexMarketplaceDir returns correct path", () => {
  const home = Deno.env.get("HOME")!;
  assertEquals(codexMarketplaceDir(), `${home}/.agents/plugins`);
});

Deno.test("codexMarketplaceFile returns correct path", () => {
  const home = Deno.env.get("HOME")!;
  assertEquals(codexMarketplaceFile(), `${home}/.agents/plugins/marketplace.json`);
});
