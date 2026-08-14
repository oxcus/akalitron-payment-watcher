# Akali Tron Payment Watcher

TRON 网络链上到账监控 —— 监听收款地址的 **TRC20(USDT)** 与 **TRX** 转入，
微单位整数精确匹配订单金额，**双数据源容灾**（TronGrid 主源 + Tronscan 回退）。

在线示例（Akali TRON波场靓号市场）：https://oxc.us

## 特性

- **双支付支持**：USDT(TRC20) + TRX，微单位整数匹配（`128.25 USDT → 128250000`），杜绝浮点误差
- **双源容灾**：TronGrid 为主，Tronscan 为回退，主源限流/故障自动切换
- **唯一尾数防碰撞**：每笔订单金额带随机识别尾数，杜绝同金额误判
- **精确匹配**：`Number(value) === order.amountMicro`，不近似
- **零依赖**：仅用 Node.js 内置 `fetch`，无需 `npm install` 任何包（Node ≥ 18）

## 目录结构

```
akalitron-payment-watcher/
├── src/
│   ├── index.js       # 入口：轮询监控 + 日志
│   ├── config.js      # 零依赖 .env 加载 + 配置
│   ├── sources.js     # TronGrid / Tronscan 双源 + 归一化
│   └── matcher.js     # 微单位精确匹配
├── test/
│   └── matcher.test.js
├── .env.example
├── .gitignore
└── package.json
```

## 快速开始

```bash
cp .env.example .env   # 填入 PAY_ADDRESS，可选填 API Key
npm start              # 或 node src/index.js
```

只跑一次（调试用）：

```bash
npm run check          # 或 node src/index.js --once
```

跑测试：

```bash
npm test
```

## 配置（.env）

| 变量 | 说明 |
|---|---|
| `PAY_ADDRESS` | 收款 TRON 地址（T 开头 34 位） |
| `USDT_TRC20` | USDT TRC20 合约（默认官方地址） |
| `TRONGRID_API_KEY` | TronGrid Key（可选，留空走公开配额） |
| `TRONSCAN_API_KEY` | Tronscan Key（可选但推荐，回退源需要） |
| `POLL_MS` | 轮询间隔毫秒（默认 15000） |

## 数据源与归一化

两个来源返回结构不同，统一归一化为 `{ usdt:[{to,amountMicro}], trx:[{amountMicro}] }`，
匹配逻辑与数据源完全解耦：

| 源 | 端点 | 说明 |
|---|---|---|
| TronGrid | `api.trongrid.io/v1/accounts/{addr}/transactions/trc20` | TRC20 转账 |
| TronGrid | `api.trongrid.io/v1/accounts/{addr}/transactions?only_to=true` | TRX 转入 |
| Tronscan | `apilist.tronscanapi.com/api/token_trc20/transfers` | TRC20 转账（limit 上限 50） |
| Tronscan | `apilist.tronscanapi.com/api/transfer?address={addr}` | TRX 转入 |

> 坑位记录：Tronscan API 的 `limit` 上限为 **50**（传 100 会返回 400）；
> 两源都只保留 `confirmed === true` 且收款方为 `PAY_ADDRESS` 的交易。

## 接入你的业务

`src/index.js` 里的 `orders` 数组换成你的真实待支付订单（`payAddress` / `amountUsdtMicro` / `amountTrxMicro`），
匹配成功后在 `✅ 已匹配到账` 处接你的发货 / 通知逻辑：

```js
if (matchPayment(order, payments)) {
  // ✅ 到账：在这里发私钥 / 发 Telegram / 标记订单已支付
}
```

## 安全说明

- **私钥不上链、不落库、不传输**：本工具只读链上交易，不接触任何私钥
- 不要在仓库里提交 `.env` 或任何真实私钥 / 数据库（已加入 `.gitignore`）
- 示例地址 `TPSnncFqwbkVKvqeq7y1w86AN999999999` 为oxc.us唯一收款地址，请替换为你自己的收款地址

## License

MIT
