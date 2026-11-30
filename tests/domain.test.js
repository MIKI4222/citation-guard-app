import assert from "node:assert/strict";
import test from "node:test";
import {
  EXAMPLES,
  U64_MAX,
  citationInput,
  inspectLink,
  maskLabels,
  minTime,
  uint64,
} from "../src/domain.js";
import { feeLabel, observeCall } from "../src/chain.js";

test("citation identity matches the contract and accepts DOI resolver URLs", () => {
  assert.deepEqual(
    citationInput("https://doi.org/10.1016/S0140-6736(97)11096-0", "9500320"),
    { doi: EXAMPLES[1].doi, pmid: EXAMPLES[1].pmid },
  );
  assert.throws(() => citationInput("10.1234/../test?value=1", "123"));
  assert.throws(() => citationInput(EXAMPLES[0].doi, "001"));
  assert.equal(
    new URL(inspectLink(EXAMPLES[1]), "https://example.org").searchParams.get(
      "doi",
    ),
    EXAMPLES[1].doi,
  );
});

test("decode masks separately and preserve unsigned sequence precision", () => {
  assert.deepEqual(maskLabels("5"), ["Correction", "Retraction"]);
  assert.deepEqual(maskLabels("4"), ["Retraction"]);
  assert.deepEqual(maskLabels("0"), []);
  assert.equal(uint64(String(U64_MAX)), U64_MAX);
  assert.throws(() => uint64(String(U64_MAX + 1n)));
  assert.equal(
    observeCall(EXAMPLES[0], "9007199254740993").args[2],
    9007199254740993n,
  );
});

test("freshness cutoff and displayed fee are explicit and exact", () => {
  assert.equal(minTime("0", 7_200_000), "0");
  assert.equal(minTime("1", 7_200_000), "3600");
  assert.equal(feeLabel(10n ** 18n + 1n), "1.000000000000000001 test GEN");
});
