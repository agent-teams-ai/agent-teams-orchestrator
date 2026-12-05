import { spawnSync } from "node:child_process";
import { readdir, realpath, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptDirectory, "../..");
const oxlintBinary = path.join(repositoryRoot, "node_modules/.bin/oxlint");
const typeScriptExtensions = new Set([".cts", ".mts", ".ts", ".tsx"]);
const excludedDirectories = new Set([".git", ".nx", "coverage", "dist", "node_modules"]);

async function exists(filePath) {
  try {
    await stat(filePath);
    return true;
  } catch (error) {
    if (error.code === "ENOENT") {
      return false;
    }
    throw error;
  }
}

async function countTypeScriptFiles(target) {
  const targetStat = await stat(target);
  if (targetStat.isFile()) {
    return typeScriptExtensions.has(path.extname(target)) ? 1 : 0;
  }
  if (!targetStat.isDirectory()) {
    return 0;
  }

  let count = 0;
  const entries = await readdir(target, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory() && excludedDirectories.has(entry.name)) {
      continue;
    }
    const entryPath = path.join(target, entry.name);
    if (entry.isDirectory()) {
      count += await countTypeScriptFiles(entryPath);
    } else if (entry.isFile() && typeScriptExtensions.has(path.extname(entry.name))) {
      count += 1;
    }
  }
  return count;
}

async function resolveTargets(cliArguments) {
  if (cliArguments.length === 0) {
    throw new Error(
      "type-aware lint requires explicit paths; use lint:typed for production coverage",
    );
  }
  const requested = cliArguments.map((target) => path.resolve(repositoryRoot, target));
  const targets = [];
  const canonicalRoot = await realpath(repositoryRoot);
  for (const target of requested) {
    const relative = path.relative(repositoryRoot, target);
    if (path.isAbsolute(relative) || relative === ".." || relative.startsWith(`..${path.sep}`)) {
      throw new Error("type-aware lint target is outside repository authority");
    }
    if (await exists(target)) {
      const physical = path.relative(canonicalRoot, await realpath(target));
      if (path.isAbsolute(physical) || physical === ".." || physical.startsWith(`..${path.sep}`)) {
        throw new Error("type-aware lint target is outside repository authority");
      }
      targets.push(target);
    } else if (cliArguments.length > 0) {
      throw new Error(`type-aware lint target does not exist: ${target}`);
    }
  }
  return targets;
}

async function main() {
  const cliArguments = process.argv.slice(2);
  const advisory = cliArguments[0] === "--advisory";
  const requestedPaths = advisory ? cliArguments.slice(1) : cliArguments;
  const targets = await resolveTargets(
    requestedPaths[0] === "--" ? requestedPaths.slice(1) : requestedPaths,
  );
  let fileCount = 0;
  for (const target of targets) {
    fileCount += await countTypeScriptFiles(target);
  }

  if (fileCount === 0) {
    console.error("type-aware lint refused to pass without TypeScript inputs");
    process.exitCode = 1;
    return;
  }

  console.log(
    `${advisory ? "Advisory type-aware" : "Type-aware"} lint inputs: ${fileCount} TypeScript file(s).`,
  );
  const oxlintArguments = [
    "--config",
    path.join(repositoryRoot, advisory ? ".oxlintrc.advisory.json" : ".oxlintrc.type-aware.json"),
    "--disable-nested-config",
    "--type-aware",
  ];
  if (!advisory) {
    oxlintArguments.push("--deny-warnings");
  }
  // Oxlint override selectors are consumer-relative, including for explicit inputs.
  oxlintArguments.push(...targets.map((target) => path.relative(repositoryRoot, target) || "."));
  const result = spawnSync(oxlintBinary, oxlintArguments, {
    cwd: repositoryRoot,
    stdio: "inherit",
  });
  if (result.error) {
    throw result.error;
  }
  process.exitCode = result.status ?? 1;
}

await main();
