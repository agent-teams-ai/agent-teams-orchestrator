import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

export interface NativeSelection {
  readonly selected: boolean;
  readonly reason: string;
  readonly base: string;
  readonly candidate: string;
  readonly checkout: string;
  readonly mergeBase: string;
  readonly paths: readonly string[];
}
export interface NativeInputs {
  /** The owner map and runner must both match the trusted base before omission. */
  readonly selectionSources: readonly [map: string, runner: string];
  readonly affected: (path: string) => boolean;
  readonly independent: (path: string) => boolean;
}
const helperSource = "scripts/ci/native-selection.ts";

function git(root: string, args: readonly string[]): string {
  return execFileSync("git", [...args], {
    cwd: root, encoding: "utf8", timeout: 10_000, maxBuffer: 8 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });
}

/** Bind the complete change to its checkout. Uncertainty selects the whole owner suite. */
export function selectNative(root: string, base: string, candidate: string, inputs: NativeInputs): NativeSelection {
  let checkout = "";
  let mergeBase = "";
  let paths: readonly string[] = [];
  const result = (selected: boolean, reason: string): NativeSelection =>
    ({ selected, reason, base, candidate, checkout, mergeBase, paths });
  if (!/^[a-f0-9]{40}$/u.test(base) || !/^[a-f0-9]{40}$/u.test(candidate)) {
    return result(true, "missing-or-invalid-revision");
  }
  try {
    if (git(root, ["rev-parse", "--verify", `${base}^{commit}`]).trim() !== base
      || git(root, ["rev-parse", "--verify", `${candidate}^{commit}`]).trim() !== candidate) {
      return result(true, "unresolved-revision");
    }
    checkout = git(root, ["rev-parse", "HEAD"]).trim();
    if (checkout !== candidate) {
      const parents = git(root, ["show", "--no-patch", "--format=%P", "HEAD"]).trim().split(" ");
      if (parents.length !== 2 || parents[0] !== base || parents[1] !== candidate) {
        return result(true, "checkout-is-not-bound-to-candidate");
      }
    }
    if (git(root, ["status", "--porcelain=v1", "--untracked-files=all"]).trim().length > 0) {
      return result(true, "checkout-has-uncommitted-inputs");
    }
    mergeBase = git(root, ["merge-base", base, candidate]).trim();
    // No rename folding: the old path and destination both enter the census.
    paths = [...new Set([
      ...git(root, ["diff", "--name-only", "--no-renames", "-z", `${mergeBase}..${candidate}`]).split("\0"),
      ...git(root, ["diff", "--name-only", "--no-renames", "-z", `${mergeBase}..${checkout}`]).split("\0"),
      ...git(root, ["diff", "--name-only", "--no-renames", "-z", base, checkout]).split("\0"),
    ].filter((path) => path.length > 0))].toSorted();
    for (const path of [helperSource, ...inputs.selectionSources]) {
      if (git(root, ["show", `${base}:${path}`]) !== readFileSync(join(root, path), "utf8")) {
        return result(true, "selector-changed-from-trusted-base");
      }
    }
    if (paths.some(inputs.affected)) {
      return result(true, "native-or-shared-input-changed");
    }
    return paths.every(inputs.independent)
      ? result(false, "complete-change-has-no-native-input")
      : result(true, "unmapped-input-changed");
  } catch {
    return result(true, "incomplete-history-or-selector");
  }
}
