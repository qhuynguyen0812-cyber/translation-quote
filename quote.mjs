export const freshnessSeconds = 300;

export function fresh(timestamp, now) {
  return Number.isSafeInteger(timestamp) && timestamp > 0 &&
    timestamp <= now && now < timestamp + freshnessSeconds;
}

function positiveInteger(text, max, message) {
  if (!/^[1-9]\d{0,9}$/.test(text) || BigInt(text) > BigInt(max)) throw new Error(message);
  return BigInt(text);
}

export function quote(wordsText, unitText, priceText, decimals) {
  const words = positiveInteger(wordsText, 10000000, "Nhập từ 1 đến 10 triệu từ, chỉ dùng chữ số.");
  const unit = positiveInteger(unitText, 10000000, "Đơn giá mỗi từ từ 1 đến 10 triệu đồng, chỉ dùng chữ số.");
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 18) throw new Error("Số lẻ của token không hợp lệ.");
  const match = /^(\d{1,16})(?:\.(\d{1,18}))?(?:e([+-]?\d{1,2}))?$/i.exec(priceText);
  if (!match) throw new Error("Không đọc được đơn vị giá VND.");
  const fraction = match[2] || "";
  const exponent = Number(match[3] || 0);
  const price = BigInt(match[1] + fraction);
  if (price <= 0n || Math.abs(exponent) > 30) throw new Error("Giá VND nằm ngoài phạm vi hỗ trợ.");
  const scale = fraction.length - exponent;
  const total = words * unit;
  const numerator = total * 10n ** BigInt(decimals + Math.max(scale, 0));
  const denominator = price * 10n ** BigInt(Math.max(-scale, 0));
  const atoms = (numerator + denominator - 1n) / denominator;
  if (atoms > (1n << 64n) - 1n) throw new Error("Số token vượt giới hạn của một khoản thanh toán SPL.");
  const padded = atoms.toString().padStart(decimals + 1, "0");
  const tail = decimals ? padded.slice(-decimals).replace(/0+$/, "") : "";
  const amount = (decimals ? padded.slice(0, -decimals) : padded) + (tail ? "." + tail : "");
  return { total, atoms, amount };
}

export function observation(payload, mint, now) {
  const row = payload[mint];
  if (!row || !Number.isFinite(row.vnd) || row.vnd <= 0 || !fresh(row.last_updated_at, now)) {
    throw new Error("Chưa có giá mới cho đúng địa chỉ token. Anh/chị có thể thử lại sau.");
  }
  return { price: String(row.vnd), time: row.last_updated_at };
}
