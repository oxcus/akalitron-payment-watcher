// 零依赖 .env 加载器 + 配置。
// 支持 KEY=VALUE 与 # 注释；已存在的环境变量优先，不覆盖。
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envFile = path.join(__dirname, "..", ".env");

function loadEnv() {
  if (!existsSync(envFile)) return;
  const lines = readFileSync(envFile, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i <= 0) continue;
    const key = t.slice(0, i).trim();
    const val = t.slice(i + 1).trim().replace(/^["']|["']$/g, "");
    if (!(key in process.env)) process.env[key] = val;
  }
}
loadEnv();

export const config = {
  // 示例地址为oxc.us唯一收款地址，请通过 .env 替换为你自己的收款地址
  payAddress: process.env.PAY_ADDRESS || "TPSnncFqwbkVKvqeq7y1w86AN999999999",
  usdtContract: process.env.USDT_TRC20 || "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
  trongridApi: process.env.TRONGRID_API || "https://api.trongrid.io",
  trongridKey: process.env.TRONGRID_API_KEY || "",
  tronscanApi: process.env.TRONSCAN_API || "https://apilist.tronscanapi.com",
  tronscanKey: process.env.TRONSCAN_API_KEY || "",
  pollMs: Math.max(3000, Number(process.env.POLL_MS || 15000))
};
