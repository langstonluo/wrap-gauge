# Wrap Gauge · 折行尺

[**在线试用 / Try it**](https://langstonluo.github.io/wrap-gauge/) · [**中英样单 / Sample review**](wrap-gauge-review.pdf) · [**定制复核 / Custom review**](#optional-custom-review)

At 240 and 480 pixels, the headline below passes every check. At 360 pixels, the reader gets **12** at the end of one line and **km** at the start of the next. Which other widths did two screenshots miss?

![At 360 px the original headline splits 12 km. The proposed headline keeps it together. Two colored tracks show where the original needs review.](preview.png)

**[Download the offline tool](https://github.com/langstonluo/wrap-gauge/raw/refs/heads/main/index.html)** and open the saved HTML file in a recent desktop browser with Chinese fonts. No install, model, server or account is needed to measure a title. Choose 中文 or English. Enter one headline, move the blue line, then select a flagged range to see the exact break. Print a proof or copy the proposed HTML.

**中文**　[在线试用](https://langstonluo.github.io/wrap-gauge/)或[下载离线版](https://github.com/langstonluo/wrap-gauge/raw/refs/heads/main/index.html)。输入一行标题，选择字号与栏宽，拖动蓝线查看原稿和建议排法。点击问题区间可直接定位。页面在本地测量，下载的记录包含输入原文，请妥善保管。

## A case you can replay

The original line reads 日落之前，沿海岸走 12 km 去看灯塔。 The [recorded browser measurements](fixtures/island.json) cover all 241 integer column widths from 240 through 480 CSS pixels at 32 px. The headline stays identical across all four trials.

| Trial | Widths to review | What remains |
| --- | ---: | --- |
| Normal wrapping | 93 | A final lone Han character at 256–287 px and a split quantity at 332–392 px |
| Strict breaks | 93 | Both ranges |
| Keep measurements together as well | 32 | The lone character |
| Also balance the lines | 0 | No flags in this capture |

At 360 px the original line breaks just before the `k` in `km`. All 61 widths from 332 to 392 have the same problem. A change that spoils even one previously clean width, or introduces horizontal overflow at any width, is excluded. Among the remaining candidates, the tool minimizes flagged widths, then the number of findings, then the amount of intervention.

These numbers belong to a saved Chrome 159 capture on Windows. Different fonts, shaping, zoom and engines can produce different measurements. The five [editorial rules](rules/) cover selected punctuation, listed units, a single Han character on the final line and horizontal overflow in short horizontal Simplified Chinese titles. Review word boundaries and meaning separately.

## Check the pack and measurements

Use Node.js 20 or newer and npm. The first command installs locked packages from npm with lifecycle scripts disabled. The remaining checks run locally.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run check
node scripts/audit.mjs fixtures/island.json
```

The tests include a valid receipt for the wrong rule, a missing width, a changed observation and a proposed repair that makes the overall score better while breaking a previously clean width. The [expected report](fixtures/expected.json) links each failure interval to an exact evidence object and a portable citation.

- `npm run verify` rebuilds the V5 image, compares the bytes, checks the single-file app and verifies and cites the five saved receipts.
- `npm run replay` mounts the pack through real local MCP stdio, runs five fixed searches, reads the matching objects and issues fresh redacted receipts. Receipt IDs and timestamps can change. The rule objects and decision must match.
- `npm run browser` repeats the live browser measurement and download with a temporary Chrome profile. Use `npm run browser -- msedge` for a locally installed Edge. Both runs use offline mode and check 1360, 390 and 320 px viewports.
- `node scripts/audit.mjs wrap-gauge.local.json` replays a file saved in the app. Keep your own files out of the repository.

## What the evidence covers

The app embeds the exact rule data fetched from [the image](pack/rules.v5). The MCP client sends only fixed queries such as `quantity unit`. No headline is part of a query. The evaluator checks measured line starts against the retrieved rules. The receipt establishes which rule was retrieved. The line positions come from the browser and remain an independent input. A test deliberately changes those positions and gets a different verdict with the same valid rules.

```text
sha256     d108b1639998c2a35303d0a53c5275f747178ebdd7157afab92f91b683f00496
stateRoot  sha256-7302067499b24c8dabc9d822d53805fdc8f8664e04d894127a6c80cfa0470f8f
```

```sh
node node_modules/@knolo/cli/bin/knolo.mjs receipt verify proof/measure.receipt.json --pack pack/rules.v5
node node_modules/@knolo/cli/bin/knolo.mjs receipt cite proof/measure.receipt.json --pack pack/rules.v5
```

See the [verification output](proof/measure.verify.json), [citation](proof/measure.cite.json) and [source rules](rules/measure.md). This standalone Lane 3 entry for the [Knolo challenge](https://github.com/HiveForensics-AI/knolo-core/issues/294) uses original sample text and original editorial rules. OpenAI Codex wrote and tested the submission for the account holder. The code, example, rules and pack are available under [Apache-2.0](LICENSE).

## Optional custom review

[See a two-page sample / 查看两页样单](wrap-gauge-review.pdf) · Original examples, tested in Chrome and Edge. The long bookshop name still breaks awkwardly after the automatic scan. Page two shows four optional break points that fix it in this sample. The book title takes an extra line at 304 px, so check the available height too.

For a public Chinese or bilingual page, a **US$129** fixed-scope review covers up to ten headlines, a before-and-after width report and suggested HTML or CSS. The work is AI-assisted. [Request a scope check](https://github.com/langstonluo/wrap-gauge/issues/new?title=Headline+review+request) with a public example and your target widths. Confirm scope, timing and payment terms before starting. Keep contact details, credentials and private material out of public issues.

**中文服务**　129 美元，复核一个公开页面的最多 10 条中文或中英混排标题。交付修改前后对照、需要复核的栏宽区间和可复制的 HTML 或 CSS。使用 AI 辅助，不需要网站后台权限。

[提交一条公开示例和目标栏宽](https://github.com/langstonluo/wrap-gauge/issues/new?title=Headline+review+request)。这是公开留言，先确认范围、交期和付款方式再开始。请勿提交联系方式、账号信息、内部文案或其他非公开资料。
