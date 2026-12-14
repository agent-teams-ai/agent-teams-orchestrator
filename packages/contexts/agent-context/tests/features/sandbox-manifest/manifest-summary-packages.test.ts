import test from "node:test";
import { qualifyManifestSummaryAuthors } from "../../qualification/manifest-summary-authors/harness/qualify.ts";

test("independent manifest summary authors use one installed contract without product dependencies", { timeout: 180_000 }, async context => {
  const evidence = await qualifyManifestSummaryAuthors(context.signal);
  context.diagnostic(JSON.stringify(evidence));
});
