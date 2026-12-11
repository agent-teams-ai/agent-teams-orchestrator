import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

export const sha256 = (bytes: string | Uint8Array): string =>
  createHash("sha256").update(bytes).digest("hex");

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function record(value: unknown): Record<string, unknown> {
  assert.ok(isRecord(value), "Expected an observed JSON object");
  return value;
}

export async function readRecord(path: string): Promise<Record<string, unknown>> {
  const value: unknown = JSON.parse(await readFile(path, "utf8"));
  return record(value);
}

export async function writeRecord(path: string, value: unknown): Promise<void> {
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`);
}

/** Closed regular-file inventory, including paths and original bytes. No links are followed. */
export async function treeIdentity(root: string) {
  const rows: { path: string; sha256: string; bytes: number }[] = [];
  async function visit(relative: string): Promise<void> {
    const entries = await readdir(join(root, relative), { withFileTypes: true });
    for (const entry of entries.toSorted((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) {
      const path = relative === "" ? entry.name : `${relative}/${entry.name}`;
      if (entry.isDirectory()) {await visit(path);}
      else {
        assert.ok(entry.isFile(), `Unexpected non-regular evidence member: ${path}`);
        const bytes = await readFile(join(root, path));
        rows.push({ path, sha256: sha256(bytes), bytes: bytes.byteLength });
      }
    }
  }
  await visit("");
  return { sha256: sha256(JSON.stringify(rows)), files: rows.length,
    bytes: rows.reduce((sum, row) => sum + row.bytes, 0), rows };
}
