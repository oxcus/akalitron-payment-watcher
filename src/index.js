// 入口：轮询监控收款地址，匹配待支付订单。
// 用法：
//   node src/index.js        持续轮询
//   node src/index.js --once 只检测一次（调试）
import { config } from "./config.js";
import { fetchPayments } from "./sources.js";
import { matchPayment, toMicro } from "./matcher.js";

// TODO: 替换为你真实的待支付订单（金额请用微单位，可带随机尾数防碰撞）
const orders = [
  {
    id: "AKL-DEMO-001",
    payAddress: config.payAddress,
    amountUsdtMicro: toMicro(128.25), // 128.25 USDT
    amountTrxMicro: 0
  }
];

function log(msg) {
  console.log(`[${new Date().toISOString()}] ${msg}`);
}

async function watchOnce() {
  const payments = await fetchPayments();
  if (!payments) {
    log("⚠️ 双源均不可用（限流 / 网络 / API Key 失效），稍后重试");
    return;
  }
  log(`数据源=${payments.source}  USDT 交易=${payments.usdt.length}  TRX 交易=${payments.trx.length}`);

  for (const order of orders) {
    if (matchPayment(order, payments)) {
      log(`✅ 订单 ${order.id} 已匹配到账！`);
      // TODO: 在这里接你的发货 / 通知逻辑（发私钥 / Telegram / 标记订单）
    }
  }
}

async function main() {
  log(`开始监控收款地址 ${config.payAddress}（轮询 ${config.pollMs}ms）`);
  await watchOnce();
  if (process.argv.includes("--once")) return;
  setInterval(watchOnce, config.pollMs);
}

main();
