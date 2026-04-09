import { defaultConfig, saveConfig } from "../lib/config.ts";
import { configDir, configFile, pluginsDir } from "../lib/paths.ts";

export async function runSetup(): Promise<void> {
  await Deno.mkdir(configDir(), { recursive: true });
  await Deno.mkdir(pluginsDir(), { recursive: true });

  try {
    await Deno.stat(configFile());
    console.log(`Config already exists at ${configFile()}`);
  } catch (error) {
    if (error instanceof Deno.errors.NotFound) {
      await saveConfig(defaultConfig());
      console.log(`Created config at ${configFile()}`);
    } else {
      throw error;
    }
  }

  console.log("Zipsa initialized successfully.");
}
