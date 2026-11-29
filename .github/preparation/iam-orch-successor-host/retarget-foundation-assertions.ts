
const assert: typeof import("node:assert/strict") = (await import("node:assert/strict")).default;
const { createHash } = await import("node:crypto");
const { lstat, readFile, realpath, writeFile } = await import("node:fs/promises");
const { isAbsolute, join } = await import("node:path");

interface Replacement {
  readonly before: string;
  readonly after: string;
}
interface FileRule {
  readonly path: string;
  readonly sha256: string;
  readonly replacements: readonly Replacement[];
}
export interface FoundationAssertionRetargetFile {
  readonly path: string;
  readonly beforeSha256: string;
  readonly afterSha256: string;
  readonly beforeBytes: number;
  readonly afterBytes: number;
  readonly mode: number;
  readonly replacements: number;
}

const rules: readonly FileRule[] = [
  {
    path: "scripts/docs/docs-protocol-profile.test.mjs",
    sha256: "4d397cc9d649de6cc7de2587d093a6a8a0769838f336c4d5dabc341d770a773b",
    replacements: [{
      before: '    "@agent-teams/engineering-foundation": "4.2.0",',
      after: '    "@agent-teams/engineering-foundation": "4.2.1",',
    }],
  },
  {
    path: "scripts/architecture/quality-source-coverage.test.mjs",
    sha256: "bc8a9e9fad7341ed632dfe0302f34abf4c55ee02c240571945fff0612847c5fb",
    replacements: [
      {
        before: '  assert.equal(pkg.devDependencies["@agent-teams/engineering-foundation"], "4.2.0");',
        after: '  assert.equal(pkg.devDependencies["@agent-teams/engineering-foundation"], "4.2.1");',
      },
      {
        before: '  assert.equal(managed.packages.engineeringFoundation.version, "4.2.0");',
        after: '  assert.equal(managed.packages.engineeringFoundation.version, "4.2.1");',
      },
    ],
  },
];
const sha256 = (bytes: Uint8Array): string => createHash("sha256").update(bytes).digest("hex");

/** Retarget exactly three owned test literals after both unchanged frozen overlays. */
export async function retargetFoundationAssertions(
  consumerRoot: string,
  actualFoundationVersion: string,
): Promise<readonly FoundationAssertionRetargetFile[]> {
  assert.equal(actualFoundationVersion, "4.2.1", "This finite reconstruction binds the actual published Foundation patch");
  assert(isAbsolute(consumerRoot) && await realpath(consumerRoot) === consumerRoot);
  const rootBefore = await lstat(consumerRoot);
  assert(rootBefore.isDirectory() && !rootBefore.isSymbolicLink());
  const prepared = [];
  for (const rule of rules) {
    const path = join(consumerRoot, rule.path);
    assert.equal(await realpath(path), path, "Retarget source cannot traverse a symbolic link");
    const metadata = await lstat(path);
    assert(metadata.isFile() && metadata.nlink === 1 && (metadata.mode & 0o777) === 0o644);
    const before = await readFile(path);
    assert.equal(sha256(before), rule.sha256, `Complete post-overlay preimage differs: ${rule.path}`);
    let text = before.toString("utf8");
    assert(Buffer.from(text).equals(before), "Retarget source must be exact UTF-8");
    assert.equal(text.split("4.2.0").length - 1, rule.replacements.length);
    for (const replacement of rule.replacements) {
      assert.equal(text.split(replacement.before).length - 1, 1, "Each complete assertion must occur exactly once");
      text = text.replace(replacement.before, replacement.after);
    }
    const after = Buffer.from(text);
    assert.equal(after.length, before.length, "This finite retarget must preserve file byte length");
    assert(!text.includes("4.2.0"));
    prepared.push({ rule, path, before, after, metadata });
  }
  const results: FoundationAssertionRetargetFile[] = [];
  for (const entry of prepared) {
    const current = await lstat(entry.path);
    assert.equal(await realpath(entry.path), entry.path);
    assert(current.isFile() && current.nlink === 1 && current.dev === entry.metadata.dev && current.ino === entry.metadata.ino);
    assert((await readFile(entry.path)).equals(entry.before), "Retarget source changed before write");
    await writeFile(entry.path, entry.after, { flag: "r+" });
    assert((await readFile(entry.path)).equals(entry.after));
    assert.equal((await lstat(entry.path)).mode & 0o777, entry.metadata.mode & 0o777);
    results.push({ path: entry.rule.path, beforeSha256: sha256(entry.before), afterSha256: sha256(entry.after),
      beforeBytes: entry.before.length, afterBytes: entry.after.length, mode: entry.metadata.mode & 0o777,
      replacements: entry.rule.replacements.length });
  }
  const rootAfter = await lstat(consumerRoot);
  assert(rootAfter.isDirectory() && rootAfter.dev === rootBefore.dev && rootAfter.ino === rootBefore.ino);
  assert.equal(results.reduce((total, file) => total + file.replacements, 0), 3);
  return results;
}
