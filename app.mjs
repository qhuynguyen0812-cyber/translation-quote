import { fresh, freshnessSeconds, observation, quote } from "./quote.mjs";

const el = id => document.getElementById(id);
const format = new Intl.NumberFormat("vi-VN");
const clock = () => Math.floor(Date.now() / 1000);
const stamp = time => new Date(time * 1000).toISOString().replace("T", " ").replace(".000Z", " UTC");
let markets, asset, rate, request = 0, loading = false, quoteText = "";

function draw() {
  if (!asset) return;
  el("copy").disabled = true;
  el("manual").hidden = el("manualLabel").hidden = true;
  const current = rate.live && fresh(rate.time, clock());
  let status = "Giá mẫu đã ghi lại. Bấm “Lấy giá hiện tại” để lập báo giá gửi khách.";
  if (rate.error) status = rate.error;
  else if (rate.live) status = current ? "Đã lấy giá hiện tại." : "Báo giá đã hết hạn. Lấy giá mới để gửi khách.";
  el("status").textContent = loading ? "Đang lấy giá từ CoinGecko…" : status;
  el("source").textContent = `1 ${asset.symbol} = ${format.format(Number(rate.price))} VND · ${stamp(rate.time)}`;
  el("feedback").textContent = "";
  quoteText = "";
  try {
    const result = quote(el("words").value.trim(), el("unit").value.trim(), rate.price, asset.decimals);
    el("total").textContent = format.format(result.total) + " ₫";
    el("amount").textContent = result.amount.replace(".", ",") + " " + asset.symbol;
    if (current && !loading) {
      const words = BigInt(el("words").value.trim()), unit = BigInt(el("unit").value.trim());
      const until = stamp(rate.time + freshnessSeconds);
      quoteText = [
        `Bản dịch · ${format.format(words)} từ × ${format.format(unit)} ₫ = ${format.format(result.total)} ₫.`,
        `Translation · ${words} source words × ${unit} VND = ${result.total} VND.`,
        `Solana · ${result.amount} ${asset.symbol} · Mint ${asset.mint}`,
        `CoinGecko · 1 ${asset.symbol} = ${rate.price} VND · ${stamp(rate.time)}`,
        `Hiệu lực đến / Valid until ${until}`, asset.priceUrl
      ].join("\n");
      el("copy").disabled = false;
    }
  } catch (error) {
    el("total").textContent = el("amount").textContent = "—";
    el("feedback").textContent = error.message;
  }
}

function selectAsset() {
  request++;
  asset = markets.assets.find(a => a.mint === el("asset").value);
  loading = false;
  rate = {price: asset.samplePrice, time: asset.sampleTime, live: false};
  el("metadata").textContent = `${asset.symbol} · ${asset.mint} · ${asset.decimals} chữ số thập phân. Đã đối chiếu mint trên Solana mainnet ở slot finalized ${markets.slot}.`;
  el("cg").href = asset.priceUrl;
  el("explorer").href = "https://explorer.solana.com/address/" + asset.mint;
  el("refresh").disabled = false;
  draw();
}

el("refresh").onclick = async () => {
  const id = ++request, chosen = asset;
  loading = true;
  el("refresh").disabled = true;
  draw();
  try {
    const res = await fetch(chosen.priceUrl, {cache: "no-store", signal: AbortSignal.timeout(12000)});
    if (!res.ok) throw new Error(`CoinGecko trả lỗi ${res.status}.`);
    const value = observation(await res.json(), chosen.mint, clock());
    if (id === request) rate = {...value, live: true};
  } catch (error) {
    if (id === request) rate = {price: chosen.samplePrice, time: chosen.sampleTime, live: false,
      error: "Đang hiển thị giá mẫu. " + error.message};
  } finally {
    if (id === request) { loading = false; el("refresh").disabled = false; draw(); }
  }
};
el("asset").onchange = selectAsset;
for (const id of ["words","unit"]) el(id).oninput = draw;
el("copy").onclick = async () => {
  draw();
  if (!quoteText) return;
  const content = quoteText;
  try { await navigator.clipboard.writeText(content); el("feedback").textContent = "Đã sao chép báo giá Việt / Anh."; }
  catch {
    el("manual").value = content;
    el("manual").hidden = el("manualLabel").hidden = false;
    el("manual").focus(); el("manual").select();
  }
};
setInterval(() => { if (rate?.live && !fresh(rate.time, clock()) && quoteText) draw(); }, 1000);

try {
  const res = await fetch("./markets.json");
  if (!res.ok) throw new Error();
  markets = await res.json();
  for (const item of markets.assets) el("asset").add(new Option(item.symbol, item.mint));
  el("asset").disabled = false;
  selectAsset();
} catch { el("status").textContent = "Chưa đọc được dữ liệu mint. Mở trang bằng máy chủ HTTP và thử tải lại."; }
