import { runRequiredNativeTests } from "../../ci/run-required-native-tests.ts";
import { selectNative } from "../../ci/native-selection.ts";
import { od043Inputs } from "./native-selection.ts";

const contract = "scripts/research/od043/required-tests.json";
const contractSha256 = "7ab6daf91727e724b662b5902c1d3ed433889b4feb797f0cf41514e51dd92cca";
const selection = process.env.GITHUB_ACTIONS === "true"
  ? selectNative(process.cwd(), process.env.NATIVE_BASE_SHA ?? "", process.env.NATIVE_CANDIDATE_SHA ?? "", od043Inputs)
  : { selected: true, reason: "complete-local-qualification" };
console.log(JSON.stringify({ suite: "od043-native-postgres", ...selection }));

if (selection.selected) {
  await runRequiredNativeTests({
    contract, contractSha256, file: "scripts/research/od043/store/store.test.ts",
    identities: 8, timeoutMs: 180_000,
  });
}
