import { runRequiredNativeTests } from "./run-required-native-tests.ts";
import { manifestFoundationInputs } from "./manifest-foundation-selection.ts";
import { selectNative } from "./native-selection.ts";

const contract = "architecture/foundation/manifest-foundation-tests.json";
const contractSha256 = "26add57603d495a1693ba9c5406e06062ddff3c7b44105787b3f0341e08e5c1d";
const file = "packages/contexts/agent-context/tests/qualification/installed/installed-foundation.case.ts";
const selection = process.env.GITHUB_ACTIONS === "true"
  ? selectNative(process.cwd(), process.env.NATIVE_BASE_SHA ?? "", process.env.NATIVE_CANDIDATE_SHA ?? "", manifestFoundationInputs)
  : { selected: true, reason: "complete-local-qualification" };
console.log(JSON.stringify({ suite: "manifest-installed-foundation", ...selection }));

if (selection.selected) {
  await runRequiredNativeTests({ contract, contractSha256, file, identities: 1, timeoutMs: 300_000 });
}
