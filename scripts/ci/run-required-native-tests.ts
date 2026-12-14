import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createProcessExecutor, type ProcessRunResult } from "node-or-bun";
import { createNodeProcessAdapter } from "node-or-bun/node";

interface RequiredNativeTests {
  readonly contract: string;
  readonly contractSha256: string;
  readonly file: string;
  readonly identities: number;
  readonly timeoutMs: number;
}

/** A child exit alone does not qualify a cancelled consumer invocation. */
export function assertRequiredNativeCompletion(
  result: Pick<ProcessRunResult, "exitCode" | "signal" | "stdout">,
  cancellation: AbortSignal,
  identities: number,
): void {
  cancellation.throwIfAborted();
  assert.equal(result.exitCode, 0, "Required native test execution failed");
  assert.equal(result.signal, null, "Required native test execution was interrupted");
  assert.ok(
    result.stdout.split(/\r?\n/u).includes(
      `Mandatory Node tests: ${identities} required identities completed or exactly excepted`,
    ),
    "Selected native test identities did not complete",
  );
}

/** Bind the consumer's reviewed inputs; Foundation owns test accounting and node-or-bun owns execution. */
export async function runRequiredNativeTests(request: RequiredNativeTests): Promise<void> {
  assert.equal(
    createHash("sha256").update(await readFile(request.contract)).digest("hex"),
    request.contractSha256,
    "Required native test identities changed from their reviewed contract",
  );
  const manifestPath = fileURLToPath(
    import.meta.resolve("@agent-teams/engineering-foundation/package.json"),
  );
  const manifest: unknown = JSON.parse(await readFile(manifestPath, "utf8"));
  assert.ok(manifest !== null && typeof manifest === "object" && "bin" in manifest);
  const bins = manifest.bin;
  assert.ok(bins !== null && typeof bins === "object" && "agent-teams-node-test" in bins);
  const bin = bins["agent-teams-node-test"];
  assert.ok(typeof bin === "string");

  const executor = createProcessExecutor(createNodeProcessAdapter());
  const cancellation = new AbortController();
  const cancel = () => { cancellation.abort(); };
  process.once("SIGINT", cancel);
  process.once("SIGTERM", cancel);
  try {
    const result = await executor.run({
      command: process.execPath,
      args: [join(dirname(manifestPath), bin), "--contract", request.contract, "--", request.file],
      cwd: process.cwd(),
      signal: cancellation.signal,
      timeoutMs: request.timeoutMs,
      strictUtf8: true,
    });
    process.stdout.write(result.stdout);
    process.stderr.write(result.stderr);
    assertRequiredNativeCompletion(result, cancellation.signal, request.identities);
  } finally {
    process.removeListener("SIGINT", cancel);
    process.removeListener("SIGTERM", cancel);
  }
}
