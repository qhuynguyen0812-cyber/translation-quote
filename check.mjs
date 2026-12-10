import assert from "node:assert/strict";
import {test} from "node:test";
import {readFileSync} from "node:fs";
import {quote, observation, fresh} from "./quote.mjs";

test("whole đồng rate and exact settlement amount", () => {
  assert.deepEqual(quote("1250", "450", "25000", 6), {total:562500n, atoms:22500000n, amount:"22.5"});
});
test("round upward by at most one base unit across decimal scales", () => {
  for (const n of [1, 19, 1250, 123456]) {
    for (const [price, numerator, denominator] of [["5344.67",534467n,100n],["1.25e-4",125n,1000000n],["2e3",2000n,1n]]) {
      for (const d of [0, 2, 6, 9]) {
        const target = BigInt(n) * 450n * denominator * 10n ** BigInt(d);
        if (target > numerator * ((1n << 64n) - 1n)) {
          assert.throws(() => quote(String(n), "450", price, d), /SPL/);
          continue;
        }
        const q = quote(String(n), "450", price, d);
        assert.ok(q.atoms * numerator >= target && (q.atoms - 1n) * numerator < target);
      }
    }
  }
});
test("reject ambiguous separators, invalid prices and impossible SPL amounts", () => {
  for (const x of ["1.250","1,250","", "1e3","-1","0","10000001"]) assert.throws(() => quote(x,"450","6000",6));
  for (const x of ["0","NaN","-3","Infinity"]) assert.throws(() => quote("900","450",x,6));
  assert.throws(() => quote("9999999","9999999","1e-8",9));
});
test("a quote needs the exact case-sensitive mint and a current observation", () => {
  const row = {vnd:5300, last_updated_at:2000};
  assert.deepEqual(observation({AbC: row}, "AbC", 2299), {price:"5300", time:2000});
  for (const now of [1999,2300,2800]) assert.equal(fresh(2000,now),false);
  assert.throws(() => observation({abc:row}, "AbC", 2000));
  assert.throws(() => observation({AbC:{...row, vnd:null}}, "AbC", 2000));
});
test("bundled observations generate quotes independently of network access", () => {
  const market = JSON.parse(readFileSync(new URL("./markets.json", import.meta.url)));
  for (const asset of market.assets) {
    assert.equal(new URL(asset.priceUrl).searchParams.get("contract_addresses"),asset.mint);
    assert.ok(quote("1250","450",asset.samplePrice,asset.decimals).atoms > 0n);
    assert.ok(asset.sampleTime <= Math.ceil(Date.parse(market.checkedAt)/1000));
  }
});
