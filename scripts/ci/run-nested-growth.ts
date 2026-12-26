import { runRequiredNativeTests } from "./run-required-native-tests.ts";
import { nestedGrowthInputs } from "./nested-growth-selection.ts";
import { selectNative } from "./native-selection.ts";

const contract = "architecture/foundation/nested-growth-tests.json";
const contractSha256 = "d66d713a70bfeef0f7d8f55154afebb633f274e3ba88fb4dd8cfec20442867f7";
const file = "packages/contexts/agent-context/tests/qualification/nested-growth/installed-nested-growth.case.ts";
const selection = process.env.GITHUB_ACTIONS === "true"
  ? selectNative(process.cwd(), process.env.NATIVE_BASE_SHA ?? "", process.env.NATIVE_CANDIDATE_SHA ?? "", nestedGrowthInputs)
  : { selected: true, reason: "complete-local-qualification" };
console.log(JSON.stringify({ suite: "installed-nested-growth-eight", ...selection }));

if (selection.selected) {
  await runRequiredNativeTests({ contract, contractSha256, file, identities: 2, timeoutMs: 300_000 });
}
