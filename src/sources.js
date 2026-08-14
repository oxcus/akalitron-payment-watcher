// 双数据源：TronGrid（主）+ Tronscan（回退）。
// 两源返回结构不同，统一归一化为 { usdt:[{to,amountMicro}], trx:[{amountMicro}] }，
// 匹配逻辑与数据源解耦（见 matcher.js）。
import { config } from "./config.js";

// ---------- 归一化 ----------

function normTronGrid({ usdt = [], trx = [] }) {
  const outUsdt = usdt.map((t) => ({ to: t.to, amountMicro: t.value }));
  const outTrx = [];
  for (const tx of trx) {
    for (const c of (tx.raw_data && tx.raw_data.contract) || []) {
      if (c.type === "TransferContract" && c.parameter && c.parameter.value) {
        outTrx.push({ amountMicro: c.parameter.value.amount });
      }
    }
  }
  return { usdt: outUsdt, trx: outTrx };
}

function normTronscan({ usdt = [], trx = [] }) {
  return {
    usdt: usdt.map((t) => ({ to: t.to_address, amountMicro: t.quant })),
    trx: trx.map((t) => ({ amountMicro: t.amount }))
  };
}

// ---------- 抓取 ----------

// 任一来源报错 / 结构异常（Key 失效、限流等）→ 返回 null，交给调用方回退
function grab(url, headers) {
  return fetch(url, { headers })
    .then(async (r) => {
      if (!r.ok) return null;
      const j = await r.json();
      return j && Array.isArray(j.data) ? j : null;
    })
    .catch(() => null);
}

async function fetchTronGrid() {
  const headers = config.trongridKey ? { "TRON-PRO-API-KEY": config.trongridKey } : {};
  const [usdt, trx] = await Promise.all([
    grab(`${config.trongridApi}/v1/accounts/${config.payAddress}/transactions/trc20?limit=100&only_confirmed=true&contract_address=${config.usdtContract}`, headers),
    grab(`${config.trongridApi}/v1/accounts/${config.payAddress}/transactions?only_to=true&limit=100`, headers)
  ]);
  if (!usdt || !trx) return null;
  return normTronGrid({ usdt: usdt.data, trx: trx.data });
}

async function fetchTronscan() {
  if (!config.tronscanKey) return null;
  const headers = { "TRON-PRO-API-KEY": config.tronscanKey };
  const grabTs = (url) =>
    fetch(url, { headers })
      .then(async (r) => {
        if (!r.ok) return null;
        return (await r.json()) || null;
      })
      .catch(() => null);
  // 注意：Tronscan API 的 limit 上限为 50，传 100 会返回 400
  const [u, t] = await Promise.all([
    grabTs(`${config.tronscanApi}/api/token_trc20/transfers?relatedAddress=${config.payAddress}&contract_address=${config.usdtContract}&limit=50&sort=-timestamp`),
    grabTs(`${config.tronscanApi}/api/transfer?address=${config.payAddress}&limit=50&sort=-timestamp`)
  ]);
  if (!u || !t) return null;
  return normTronscan({
    usdt: (u.token_transfers || []).filter((x) => x.confirmed === true && x.event_type === "Transfer" && x.to_address === config.payAddress),
    trx: (t.data || []).filter((x) => x.confirmed === true && x.transferToAddress === config.payAddress)
  });
}

// 主源优先，失败自动回退；双源均失败返回 null
export async function fetchPayments() {
  const primary = await fetchTronGrid();
  if (primary) return { source: "trongrid", ...primary };
  const fallback = await fetchTronscan();
  if (fallback) return { source: "tronscan", ...fallback };
  return null;
}
