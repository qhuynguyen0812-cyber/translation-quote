# Báo giá bản dịch

A Vietnamese translator quotes a client in VND per source word. The client wants to pay in JUP or USDC on Solana. This tool gives them a shared bilingual quote with the exact token amount, mint, market observation and expiry time.

[Open the live app](https://qhuynguyen0812-cyber.github.io/translation-quote/) · [Watch the 64-second walkthrough](https://qhuynguyen0812-cyber.github.io/translation-quote/output/playwright/translation-quote.mp4)

## Try it

Run `python -m http.server 8764 --bind 127.0.0.1` in this directory and open <http://127.0.0.1:8764/>. Select a token, enter a word count and a VND rate per word, then click **Lấy giá hiện tại** for a current CoinGecko price. **Sao chép báo giá Việt / Anh** copies the quote for the client. On browsers with clipboard restrictions it selects a text box for manual copying. The app serves static files and runs on mobile or desktop.

The opening example uses 1,250 words at 450 VND per word, a total of 562,500 VND. At the saved rate of 5,344.67 VND per JUP, the smallest amount that covers the quote is 105.245039 JUP. Select a different token to compare the amount for the same job. The opening screen labels the saved rate and enables copying only after a successful refresh. A current price is valid for five minutes measured from CoinGecko's update time. The quote records a reference price for negotiation. The parties settle payment separately.

![A current translation quote in JUP](output/playwright/current.png)
![Source and finalized mint details for USDC](output/playwright/mint.png)
![Mobile layout using the saved example](output/playwright/mobile.png)

## How CoinGecko API is used

CoinGecko's public token-price endpoint resolves the exact case-sensitive Solana mint and returns its VND spot price and observation timestamp. Quotes use the returned price even for USDC. A zero, missing, expired or future-dated observation fails validation. A rate limit leaves the saved sample visible. Draft word counts and rates stay in the browser. Only the chosen mint is sent to CoinGecko.

## How Solana is used

The sample file records each mint's decimal precision from the initialized SPL mint account using a finalized Solana mainnet RPC read. The verifier checks the mint account type and token program. For a VND total and a snapshot price, the app uses integer arithmetic to find the smallest token amount that covers the total, rounding upward to the nearest base unit. Requests exceeding the SPL u64 transfer range are rejected. The source links and mainnet slot are visible under the disclosure below the form.

## Reproduce

- `python capture.py` refreshes the two sample observations and their chain metadata. Requires Python 3.10 or newer and network access.
- `node --test check.mjs` runs the offline arithmetic, freshness, mint matching and saved sample checks.

Built with OpenAI Codex in December 2026 for the Long Tail **Consumer Apps** track. This project estimates the amount to quote before a job is paid. It needs no wallet connection, transaction signature or API key.
