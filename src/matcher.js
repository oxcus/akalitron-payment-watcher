// 微单位精确匹配：杜绝浮点误差与"近似匹配"误判。
// amountMicro 为微单位整数（USDT/TRX 均为 6 位小数）。

export function matchPayment(order, payments) {
  // USDT / TRC20：需校验收款方地址 + 金额完全相等
  for (const t of payments.usdt || []) {
    if (t.to !== order.payAddress) continue;
    if (Number(t.amountMicro) === order.amountUsdtMicro) return true;
  }
  // TRX：金额完全相等
  if (order.amountTrxMicro > 0) {
    for (const t of payments.trx || []) {
      if (Number(t.amountMicro) === order.amountTrxMicro) return true;
    }
  }
  return false;
}

// 金额 → 微单位整数（避免 JS 浮点误差）
export function toMicro(amount, decimals = 6) {
  return Math.round(Number(amount) * 10 ** decimals);
}
