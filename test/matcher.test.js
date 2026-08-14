import { test } from "node:test";
import assert from "node:assert/strict";
import { matchPayment, toMicro } from "../src/matcher.js";

const ADDR = "TPSnncFqwbkVKvqeq7y1w86AN999999999";

test("USDT 微单位精确匹配", () => {
  const order = { payAddress: ADDR, amountUsdtMicro: 128250000, amountTrxMicro: 0 };
  const payments = { usdt: [{ to: ADDR, amountMicro: "128250000" }], trx: [] };
  assert.equal(matchPayment(order, payments), true);
});

test("同金额不同尾数不误判", () => {
  const order = { payAddress: ADDR, amountUsdtMicro: 128250000, amountTrxMicro: 0 };
  const payments = { usdt: [{ to: ADDR, amountMicro: "128250001" }], trx: [] };
  assert.equal(matchPayment(order, payments), false);
});

test("收款方不是本地址不匹配", () => {
  const order = { payAddress: ADDR, amountUsdtMicro: 128250000, amountTrxMicro: 0 };
  const payments = { usdt: [{ to: "TPSnncFqwbkVKvqeq7y1w86AN999999999", amountMicro: "128250000" }], trx: [] };
  assert.equal(matchPayment(order, payments), false);
});

test("TRX 精确匹配", () => {
  const order = { payAddress: ADDR, amountUsdtMicro: 0, amountTrxMicro: 3865000 };
  const payments = { usdt: [], trx: [{ amountMicro: "3865000" }] };
  assert.equal(matchPayment(order, payments), true);
});

test("TRX 金额不符不匹配", () => {
  const order = { payAddress: ADDR, amountUsdtMicro: 0, amountTrxMicro: 3865000 };
  const payments = { usdt: [], trx: [{ amountMicro: "3865001" }] };
  assert.equal(matchPayment(order, payments), false);
});

test("toMicro 无浮点误差", () => {
  assert.equal(toMicro(128.25), 128250000);
  assert.equal(toMicro(0.01), 10000);
});
