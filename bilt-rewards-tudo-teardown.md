# Bilt Rewards Teardown and Tudo / Tudo Card Adaptation Blueprint

**Research date:** 18 December 2026  
**Analyzed Bilt Android build:** `4.210.0` (version code `179693842`), APK SHA-256 `e4960f1c61f7af2ee0d0036821070437bdad1a8b03102e08e1d81e0c1dd39ac6`  
**Scope:** Bilt public web properties, public product and help pages, login/app JavaScript chunks, and static analysis of the Bilt Android APK using REA and JADX, plus exact Hermes bytecode string-table extraction for the React Native bundle.

> **Evidence labels used throughout**
>
> - **Observed** — directly present in an analyzed file, REA Evidence record, public page, or extracted bytecode string.
> - **Inferred** — reasoned synthesis from observed patterns; not runtime-proven.
> - **Unknown** — no sufficient static evidence; requires runtime testing, commercial contracts, or source access.
>
> **Important limitation:** this is a static teardown. No Bilt private endpoints were called, no traffic was intercepted, no APK was executed, and Hermes bytecode was not fully decompiled. Static evidence shows that a route, string, class, or SDK exists; it does not prove that every feature is live, available in every market, or implemented exactly as the client implies. Product terms may change after the research date, and the analyzed APK is one minor version behind the public Play listing. Secret-like values found in bundles (tokens, keys, identifiers) are deliberately not reproduced in this report.

---

## Contents

1. [Executive summary](#1-executive-summary)
2. [Research scope and evidence quality](#2-research-scope-and-evidence-quality)
3. [What Bilt is and how it likely makes money](#3-what-bilt-is-and-how-it-likely-makes-money)
4. [Product and journey architecture](#4-product-and-journey-architecture)
5. [Technical architecture](#5-technical-architecture)
6. [Domain model and ledger design](#6-domain-model-and-ledger-design)
7. [API surface and data contracts](#7-api-surface-and-data-contracts)
8. [Security, fraud, privacy, and compliance](#8-security-fraud-privacy-and-compliance)
9. [UX and growth mechanics](#9-ux-and-growth-mechanics)
10. [Observed vs. inferred vs. unknown ledger](#10-observed-vs-inferred-vs-unknown-ledger)
11. [Tudo and Tudo Card adaptation blueprint](#11-tudo-and-tudo-card-adaptation-blueprint)
12. [Tudo technical architecture and data contracts](#12-tudo-technical-architecture-and-data-contracts)
13. [Tudo phased roadmap, economics, and KPIs](#13-tudo-phased-roadmap-economics-and-kpis)
14. [Risks, open questions, and recommendations](#14-risks-open-questions-and-recommendations)
15. [Evidence ledger](#15-evidence-ledger)

---

## 1. Executive summary

1. **Bilt is best understood as a verified-housing membership and ledger wrapped around rent, not as a card company with a rent feature.** The card, housing-payment rails, reward currencies, neighborhood offers, Rent Day ritual, and concierge all hang off proof that a member pays housing. Housing is the distribution wedge and the identity anchor; the card is the monetization and habit engine. **Inferred** from the product graph and observed client modules.

2. **The keystone mechanism is Bilt's separation of "housing payment" from "card balance."** Observed app copy describes housing payments processed on the Bilt Card and paid off from a linked bank account within 24 hours, with a separate housing credit line / no preset limit described in BiltProtect-related copy. If the linked bank account lacks sufficient funds, observed copy states a **$50 fee** and that the charge is made on the credit line. Mortgage copy is more specific: mortgage payments do not post to the Bilt Card line of credit and are processed using the Bilt Card and paid off from the linked bank account within 24 hours. This is an underwriting and trust innovation as much as a payments feature. **Observed** (public and bundle copy); economics **Inferred**.

3. **Bilt runs a dual reward system.** Bilt Points coexist with **Bilt Cash**. A member can choose **Housing-only** rewards (housing-point multiplier rises with everyday spend relative to housing payment: `25% → 0.5X`, `50% → 0.75X`, `75% → 1X`, `100%+ → 1.25X`) or **Flexible Bilt Cash** (`4% back in Bilt Cash on everyday spend`, with housing points up to `1X` unlocked by redeeming Bilt Cash at `$30 Bilt Cash = 1,000 Bilt Points`). **Observed** on the public card page at research time; not all terms independently verified.

4. **The point ledger is stateful and expiry-aware.** The client references a reward-activity endpoint with `PENDING`, `SPENDABLE`, and `EXPIRED` states, and observed copy says **Bilt Cash expires 12 months after the month it was earned**, with redemptions consuming amounts closest to expiration first. That implies lot-level accounting, pending/spendable separation, expiration jobs, and clawback paths. **Observed** strings; lot mechanics are **Inferred**.

5. **Bilt's neighborhood layer turns the card from a payment instrument into a local-commerce distribution network.** Public copy claims Neighborhood Benefits at **50,000+ merchants**, with dining, fitness, pharmacy, parking, and home-related rewards. The bundle exposes map and merchant modules, a "House Account," mobile checkout, POS visits/orders, neighborhood credits, and a Neighborhood Pass Apple Wallet pass endpoint. **Observed**. This is a two-sided rewards graph: members get stacked points and perks; merchants get demand and attribution without necessarily adopting new hardware.

6. **The client is a large, modular React Native/Expo app with aggressive native capabilities and over-the-air updates.** The Android build contains 39,344 classes across 9 DEX files and a 48.7 MB Hermes HBC v99 bundle (`176,824` functions, `196,681` exact strings). Native modules cover device keys and Play Integrity attestation, Google Wallet push provisioning, NFC/HCE, camera document/ID capture, calendar, Firebase push, and third-party SDKs for fraud, KYC, document verification, card-data vaulting, 3DS, and e-signature. **Observed**.

7. **The backend surface is domain-oriented and mostly REST-like, while GraphQL is used heavily for content, placement, and configuration.** Exact path strings cover payments, autopay, rent fee previews, loyalty activity, partner transfers, card actions, POS/house accounts, benefits, properties, leases, mortgages, and rewards. Extracted GraphQL operations include `GetAllFeatureToggles`, `BiltCashCategoriesQuery`, `RentDayBenefitSets`, `WalletMultipliersQuery`, `ThirdPartyCardsBlockedListQuery`, and many DatoCMS-style editorial queries. **Observed**; split of responsibilities is **Inferred**.

8. **Trust is manufactured through layered security and third-party specialists.** Observed elements include OIDC/FusionAuth-style code exchange, PKCE parameters, bearer/device tokens, Android Keystore-backed device keys with Play Integrity attestation, rooted-device blocking, screen-capture prevention, reCAPTCHA Enterprise on SMS auth, Sardine and SEON fraud/alternative-verification flows, DBSC refresh recovery, VGS/Dyneti card-data capture, Adyen 3DS, Plaid/Finicity/Argyle/OneFootprint integrations, and FullStory session replay. **Observed** presence; runtime enforcement depth is **Unknown**.

9. **The reward for Tudo is not "clone Bilt's credit card."** East Africa's constraints — M-Pesa dominance, bank/PSP licensing, thin credit infrastructure, merchant hardware fragmentation, and privacy expectations — make a card-first copy unattractive. The stronger play is to **own the household housing/utility payment ledger, use open rails (M-Pesa, bank, KE-QR), make rewards merchant-funded and instantly useful, and treat the physical/virtual Tudo Card as a partner-issued credential layer** once recurring household cash flows are captured.

10. **The priority order for Tudo should be:** (1) rent and utility orchestration with immutable receipts and fee transparency; (2) a KES 1-pegged TudoPoints ledger with pending/spendable states and partner-funded economics; (3) zero-hardware merchant QR rewards inside dense 2 km zones; (4) privacy-safe aggregate neighbor-spend analytics and AI household assistance; (5) partner-issued Tudo Card with wallet tokenization; and only later, regulated credit products and rent/credit reporting.

---

## 2. Research scope and evidence quality

### 2.1 Artifacts examined

| Artifact | What was examined | Observed scale / notes | Evidence |
|---|---|---|---|
| Bilt marketing website | Next.js/Turbopack marketing JS chunks from the public site | 55 chunks, 2,565,544 bytes; REA examined 154/154 targets within view | `ev_79b2a3ebfb3a021c3f32c4bb133dd52ead2098baf8aaf2b786484657c8f47100`; summary `ev_661aa426c1198e63b1ea955cf064ee67c7ad1749c57d4d3aafeaa414c235029e` |
| Bilt login/app web shell | Login HTML, headers, and all unique immutable chunks referenced by the shell | 112/112 unique chunks fetched, 8,044,558 bytes | Static inventory; REA analysis `ev_32df4c1ed133585b27565f45559652ba09729aa7788615493555805d217ed386` |
| Login/app JS REA analysis | Structure-only semantic run over 112 JS modules | 1,977,667 AST nodes, 1,031 findings; application coverage `partial`; semantic coverage partial (90 unknown, 33 limited, 1 not examined) | `ev_32df4c1ed133585b27565f45559652ba09729aa7788615493555805d217ed386` |
| Public card, neighborhood, FAQ/help pages | Card lineup, reward tiers, service model, payment rails, neighborhood description | Used for public product facts; dynamic/regional variations not tested | `web/card.html`, `web/neighborhood.html`, other saved public pages |
| Android APK `Bilt-Rewards-4.210.0-APKPure.apk` | Static structure, manifest, DEX, assets | 117,011,448 bytes; package `com.biltrewards.bilt`; version `4.210.0` (`179693842`); min SDK 32, target SDK 36 | APK summary `ev_5056bb461054808c4166baf036d052a7dba0572b89da38317f6d2e00f3853d5d`; parent `ev_a5d6cff9972a11987e6611ffc28cd144adfdf7dadb29b0739eb7aa66069fe0a5` |
| APK signature metadata | Declared signing certificate and verification state | REA signature verification `not_performed`; declared v2/v3 certificate SHA-256 matches the digest published in Bilt's `assetlinks.json` | `ev_142d0d5f56974b83e739bc0f0f07d81943955973ebb94c7654855ab765a6771d`; parent `ev_29c110dabc85411d0ce43aceae1d291ae63bb491be5b60cd0f19dc37980e3011` |
| Manifest/component facet | Activities, services, receivers, providers, intent filters | 93 components: 34 activities, 29 services, 11 receivers, 19 providers; 15 exported, 68 not exported, 10 unknown | Parent `ev_d44ea7d7865aa14fdf3daa9c7a4209825f21db6d73c3de8ca146d344b9a6d799`; page `ev_9fd57c68fc81cebd00dfbc46eece3c81dd005008f7beab295aac05be3843550a` |
| APK assets | `index.android.bundle`, `app.config`, `app.manifest`, SDK assets | 2,548 ZIP entries; 9 DEX files; 39,344 classes; Hermes bundle 48,679,216 bytes | `ev_5056bb461054808c4166baf036d052a7dba0572b89da38317f6d2e00f3853d5d`; extracted assets |
| Hermes exact string table | HBC v99 header and string table parsed with a validated exporter | 176,824 functions; 196,681 strings (4,750 UTF-16, 3,384 overflow); 92,313 identifiers; 1,060 URLs / 190 domains; 1,900 path-like strings | `hermes-exact/strings-all.txt`, `strings-with-meta.json`, `paths.txt`, `urls-filtered.txt` |
| GraphQL operation inventory | Operation names extracted from string table | 145 named operations, overwhelmingly content/configuration queries | `hermes-exact/graphql-operations.txt` |
| Extracted JS/API path inventory | Route and path-like strings from login chunks | 581 path-like route strings; scan counted 825 API-ish paths, 319 flag-like strings, 102 domains | `analysis/login-js-paths.txt`, scan output |
| Native classes via REA/JADX | Selected Bilt and third-party classes | Device key, push provisioning, identity, camera, calendar, FCM, token providers | Evidence IDs in §15 |

### 2.2 Authenticity and confidence

- The analyzed APK is treated as **high-confidence official-aligned**: package name, Expo project metadata, Bilt domains, and the declared v2/v3 signing certificate digest `f9d7deb8453ead7ecd6e41f014cc0701be956e928d6cedf94c2a01ab29afda36` match Bilt's published `assetlinks.json`. REA did not cryptographically verify the signature, so this is alignment evidence rather than independent signature verification.
- Public product pages are used only for commercial/product claims (card tiers, reward mechanics, issuer/servicer, Neighborhood Benefits scale, payment methods). They are timestamped by the research date.
- Client strings and endpoints are treated as **capability evidence**. They do not prove server behavior, authorization rules, data retention, or live rollout.
- The login/app JS REA run was **structure-only** and budget-limited; direct static inspection of modules and extracted strings was used for concrete endpoint/identifier claims. Do not interpret `coverage.application=partial` as full semantic coverage.
- No Hermes bytecode decompiler was available (no Python runtime). Exact string extraction plus JADX/native inspection was sufficient for this teardown; function-level control flow inside the JS bundle remains unverified.

### 2.3 File hashes for reproducibility

| File | SHA-256 |
|---|---|
| `Bilt-Rewards-4.210.0-APKPure.apk` | `e4960f1c61f7af2ee0d0036821070437bdad1a8b03102e08e1d81e0c1dd39ac6` |
| `index.android.bundle` | `74b7d05c0303620f8555cd3af9eba5a41978b06d19b2b43f234a8bfdb9d2a3b7` |
| `strings-all.txt` | `4a208d1663e5e11e4d0fd18274b8e356f6a925003e85e5f34ce16f28077a5122` |
| `app.config` | `215aa317d8b305b1980f4b573ea0587b463867ea3f0b8338177285c78ab8a994` |
| `sentry-external-modules.txt` | `55da8ab582a8ad9e922825346048fa27a678e58f2841822bdf62fce7518b63eb` |

---

## 3. What Bilt is and how it likely makes money

### 3.1 Product thesis

**Observed product graph:** a member creates an account, links or verifies a housing obligation (rent, mortgage, HOA), pays housing through Bilt rails, optionally opens a Bilt Card or links third-party cards, earns points/cash, redeems with travel partners or neighborhood merchants, and engages with recurring rituals such as Rent Day and Daily Rewards.

```
Verified household + housing obligation
        │
        ├── Housing payment rails (rent / mortgage / HOA / utilities-adjacent)
        │        └── BiltProtect, autopay, fee preview, rent split, BillPay
        ├── Bilt Card (Blue / Obsidian / Palladium) + linked third-party cards
        │        └── earn multipliers, card controls, installments, offers
        ├── Rewards ledger (Bilt Points + Bilt Cash)
        │        ├── travel transfers, travel portal, experiences
        │        ├── rent/statement credits, gift cards, dining, fitness
        │        └── Rent Day, referrals, milestones, daily rewards
        ├── Neighborhood network (merchants, POS/house accounts, map, mobile checkout)
        └── Resident/home services (lease, rent credit reporting, home maintenance,
                 property access, mortgage, home buying, concierge)
```

**Inferred thesis:** Bilt monetizes the *whole housing-connected household*, not just housing payment. Housing creates verified identity, recurring engagement, and a reason to open a card without a traditional card-acquisition pitch. The card and merchant network then capture everyday spend and produce interchange/partner economics. Rewards are the connective tissue that shifts spend from other cards to Bilt and into partner merchants.

### 3.2 Observed card lineup and reward rules (public pages, research date)

| Card | Annual fee (observed) | Notable observed positioning |
|---|---|---|
| Bilt Blue | `$0` | Entry card; points on rent with no transaction fee and everyday multipliers |
| Bilt Obsidian | `$95` | Mid-tier; higher everyday/dining/travel multipliers and card-specific benefits |
| Bilt Palladium | `$495` | Premium tier; top multipliers and travel/partner benefits |

- **Issuer / servicer / network (Observed):** issued by **Column N.A., Member FDIC**; card serviced by **Cardless Inc.**; **Mastercard** network.
- **Rent/mortgage/HOA fee (Observed):** card page states all cards have **no transaction fee** on rent, mortgage, or HOA payments.
- **Points transfers (Observed):** points transfer **1:1** to airline and hotel partners on the public page (actual partner eligibility and any transfer-bonus mechanics vary).
- **Housing-only vs Flexible Bilt Cash (Observed on public card page):**
  - Housing-only: everyday spend as a share of housing payment determines housing points multiplier: `25% → 0.5X`, `50% → 0.75X`, `75% → 1X`, `100%+ → 1.25X`. The page illustrates `$2,000` rent producing `1,000 / 1,500 / 2,000 / 2,500` points; below 25% it shows `250` points.
  - Flexible Bilt Cash: `4% back in Bilt Cash on everyday spend`; housing points up to `1X` unlocked by redeeming Bilt Cash at `$30 Bilt Cash = 1,000 Bilt Points`.
  - The exact tier table, caps, eligibility, and current terms must be verified against live card terms before financial modeling. **Observed** page content; **Unknown** legal terms beyond the page snapshot.
- **Bilt Cash expiration (Observed string):** Bilt Cash expires `12 months after the month it was earned`; when redeemed, amounts closest to expiration are consumed first.
- **BiltProtect-related mechanics (Observed copy):** housing payments are processed on the Bilt Card and paid off from the linked bank account within 24 hours; sufficient funds are required; insufficient funds trigger a `$50 fee` and the charge is made on the credit line. Mortgage copy says mortgage payments do not post to the Bilt Card line of credit and are processed using the Bilt Card and paid off from the linked bank account within 24 hours (statement credit may take up to 7 business days).
- **Rent rails (Observed public/help/FAQ):** rent by landlord portal integration, ACH account/routing details, Venmo, check-on-behalf, or card; no transaction fee or portal convenience fee claimed; landlord sees a standard payment. Supported mortgage servicers can be linked directly; otherwise BillPay virtual account details are used.
- **Rent Day (Observed public/strings):** recurring first-of-month event with themed offers, benefit sets, transfer-bonus banners, and a countdown tile.
- **Neighborhood Benefits (Observed public):** `50,000+ merchants`; examples include up to `+3X` at `20,000+ local restaurants`, classes/redeem points at fitness studios, HSA/FSA savings at Walgreens, parking, member-only dining/comedy experiences.

### 3.3 How the money likely flows (Inferred; not disclosed)

Static evidence cannot reveal Bilt's revenue mix. The plausible streams, consistent with observed structures, are:

| Stream | Mechanism | Evidence basis | Confidence |
|---|---|---|---|
| Card interchange | Bilt Card spend generates network/interchange economics shared through issuer/partner arrangements | Card products, issuer/servicer/network, card rewards | High (industry logic) |
| Annual fees | `$95` Obsidian and `$495` Palladium | Public card page | High |
| Interest and fees on revolving balances | Standard credit card economics; housing is designed to be paid off within 24h to avoid fees/interest | Card terms framing, BiltProtect copy | Medium; rates not inspected |
| Merchant/partner economics | Neighborhood offers, place-based promotions, merchant-funded perks, POS/house-account integration | Neighborhood merchant scale, POS endpoints, offers/benefits | Medium |
| Travel/redemption margin | Travel portal bookings, hotel/flight inventory, experiences, point-transfer partnerships | Travel modules, partners, portal endpoints | Medium |
| Breakage/expiry | Unredeemed points and expiring Bilt Cash | Expiration strings and reward states | Medium |
| Bilt Cash value spread | Bilt Cash earned as a percentage and redeemed at stated conversion; actual funding/liability accounting not visible | Bilt Cash mechanics | Low–Medium |
| Data/analytics | Aggregated neighborhood and merchant insights | Merchant/POS/benefits telemetry and analytics SDKs | Low; not proven |

**Tudo implication:** do not underwrite a rewards program on interchange alone in Kenya, where card penetration and interchange economics differ materially. Anchor rewards to **merchant-funded promotions, partner fees, and transparent service economics**, with breakage and float carefully accounted for as liabilities rather than revenue.

## 4. Product and journey architecture

### 4.1 Acquisition, sign-up, and authentication

**Observed route surface (web/login bundles):**

- Entry/auth: `/signup`, `/login/*`, `/authorization/code-exchange`, `/login/code-exchange`, `/public/auth/sms`, `/public/auth/dbsc`, `/auth/seon-alt-verification`.
- Core app shells: `/account/rent/*`, `/account/mortgage/*`, `/account/home/*`, `/payment/rent*`, `/card/*`, `/rewards/*`, `/neighborhood*`, `/homes/*`, `/lease-management`, `/lease-sign`.
- Reward verticals: `/rewards/travel`, `/rewards/dining`, `/rewards/pharmacy`, `/rewards/fitness`, `/rewards/rent-day`, `/rewards/daily-rewards`, `/rewards/experiences`, `/rewards/map`.
- Account and servicing: `/payment-history`, `/autopay/configs`, `/payment-instruments`, `/wallet`, `/benefits/...`, `/offers`, `/properties/...`.

**Observed authentication mechanics:**

- FusionAuth/OIDC-style authorization-code exchange (`/authorization/code-exchange`, `/login/code-exchange`, `fusionAuth/getAccessToken`).
- Access, ID, and refresh tokens; `Authorization: Bearer`; `X-Bilt-Device-Token`; vendor-prefixed `VND.Bilt.deviceToken`; `Bilt-Client-Name`; `Bilt-Client-Version`.
- PKCE/OAuth parameter detection (`client_id`, `response_type`, `code_challenge`, `redirect_uri`).
- reCAPTCHA Enterprise integrated on the SMS auth path (`/public/auth/sms`).
- Client-side `isAuthenticated` state in `localStorage` with Redux Persist and `withXSRFToken` handling.
- DBSC endpoint (`/public/auth/dbsc`) and token refresh/recovery modules in the bundle.
- Keycloak-style backend realm paths are present in the bundle: `/realms/BILT/account`, `/realms/BILT/bilt-sessions` (observed strings; exact deployment role **Unknown**).

**Inferred journey:** marketing or referral → sign-up/login → identity and device binding → housing/property discovery or application → rent verification and payment-method setup → first housing payment → card application/waitlist or linked-card setup → rewards activation → neighborhood and Rent Day engagement. The client includes card-application readiness, waitlist, and upsell routes, implying controlled/sequenced card onboarding rather than instant issuance for everyone.

**Unknown:** exact KYC/KYB vendors per step, identity-proofing sequence, credit-bureau dependency, state/country eligibility, invitation gating, and whether card issuance is instant for any cohort.

### 4.2 Housing payments: rent, mortgage, HOA, and utilities

**Observed housing/payment paths (exact strings):**

- Core: `/payment/rent`, `/payment/rent/v2`, `/payment/rent/v2/request/`, `/payment/rent/fee-preview`, `/payment/rent/fee-schedule`, `/payment/rent/points`, `/payment/effective-payment-limit`, `/payment/tenant-ledger`, `/payment/check/fee`.
- Orchestration and history: `/payment/autopay`, `/payments/autopay`, `/autopay/configs`, `/autopay/list`, `/autopay-plans/contractual-payment`, `/payments/scheduled`, `/payment/history/v3`, `/payment/authorization/history`, `/payment-overrides`, `/payment-intent`, `/payment-methods`, `/payment-instruments`.
- Third-party card and external-method handling: `/payment/third-party-card`, `/payment/third-party-card/challenge/`, `/wallet/cash-app/link-requests`, `/wallet/link`, `/wallet-payment-config`.
- Expected/AI payment insight: `/payment/expected-ai-payment/latest`, `/payment/expected-ai-payment/history?includeReceived=`.
- Split rent: `/rent-split/choose-plan`, `/rent-split/plan-details`, `/rent-split/review`, `/rent-split/success`; bundle modules `RentSplitSheets`, `FlexSplitRentButton`, feature path `payments/features/inn-pay` and `payments/features/split-over-time`.
- Resident/property side: `/resident/connect`, `/resident/lease/`, `/resident/unit`, `/resident/ledger/history`, `/property-manager`, `/property-manager/address`, `/property/rentals/autopay`, `/property/out-of-network-unit`, `/properties/search`, `/properties/address-search`, `/properties/parse-link`, `/resident-connections`, `/lease-guests`.
- Rent credit reporting: `/rent-credit-reporting/user/opt-in`, `/rent-credit-reporting/user/opt-in/prefill`, `/rent-credit-reporting/history`, `/rent-credit-reporting/payment/history`, `/rent-credit-reporting/lease/upload-url`, `/rent-credit-reporting/lease/extractor`.
- Mortgage: `/mortgage/borrower/claim`, `/mortgage/borrower/connection`, `/mortgage/loans/`, `/mortgage/loans/payments/`, `/mortgage/fee-schedule`, `/mortgage/contact-match`, `/mortgage/sso-start`, `/mortgage/onboarding/checklist`.
- Utility-adjacent: `/utility-enrollments`, `/utility-enrollments/ssn-on-file` (observed path; full utility product scope **Unknown**).

**Observed payment-method/status vocabulary (Hermes strings):** `ACH`, `BANK_ACCOUNT`, `CHECK`, `VIRTUAL_ACCOUNT`/`VACCOUNT`, `VENMO`, `CARD`, `CREDIT_CARD`, `THIRD_PARTY_CARD`, `BANK_TRANSFER`, `DEBIT`, `WALLET`, `APPLE_PAY`, `GOOGLE_PAY`, `CASH_APP`, `AFTERPAY`, `CREDIT`, `MANUAL`, `RPPS`; statuses include `DRAFT`, `SCHEDULED`, `SUBMITTED`, `PENDING`, `PENDING_REVIEW`, `PROCESSING`, `APPROVED`, `COMPLETED`, `PAID`, `FAILED`, `DECLINED`, `REJECTED`, `RETURNED`, `REVERSED`, `CANCELED`/`CANCELLED`, `EXPIRED`.

**BiltProtect and fee logic (observed copy, mechanism Inferred):**

- BiltProtect frames rent as a pass-through: the member must have sufficient funds in a linked bank account; the housing charge is paid off from that account within 24 hours so it does not become a revolving balance. Copy warns that if funds are insufficient at submission, a `$50` fee applies and the charge is made on the credit line.
- `/payment/rent/fee-preview` and `/payment/rent/fee-schedule` imply fee computation is surfaced before confirmation, likely by method, amount, and property/rail.
- Mortgage copy separately states that mortgage payments do not post to the Bilt Card line of credit and are paid off from the linked bank account within 24 hours; statement credit can take up to 7 business days.
- **Inferred controls:** linked-bank re-verification before housing payment; effective-payment-limit checks; insufficient-funds detection at submission; idempotent payment intents; schedule/autopay retries; tenant-ledger reconciliation; manual and third-party-card fallbacks.

**Strategic read:** BiltProtect converts a credit card into a *verified debit-like housing rail* for rent while preserving card-network reward mechanics. It solves three problems at once: landlord acceptance (looks like a normal payment), member cash-flow timing (no immediate balance hit if funded), and Bilt's credit risk (24-hour payoff). **This is the single most important pattern for Tudo to adapt — but without creating unlicensed credit exposure.**

### 4.3 Card lifecycle and servicing

**Observed route/module surface:**

- Application and products: `/bilt-card/card-application`, `/bilt-card/card-application/readiness`, `/bilt-card/card-application/waitlist`, `/bilt-card/card-products`, `/bilt-card/upsells/`, `/bilt-card/penthouse-invites/`.
- Cards and controls: `/bilt-card/cards`, `/bilt-card/cards/activate-tap`, `/bilt-card/cards/sensitive/authorization-token`, `/bilt-card/account/attributes`, `/bilt-card/authorized-users/invitations/*`.
- Partner integrations: `/bilt-card/cardless/sdk/auth/token`, `/bilt-card/knot-link-card?merchantId=`, `/card/knot-link-card?merchantId=`.
- Installments and offers: `/bilt-card/installments/offers`, `/bilt-card/installments/plans`, `/bilt-card/installments/preferences`, `/bilt-card/offers/referral`, `/bilt-card/point-accelerator/summary`.
- Bundle UI modules observed: `CardActions`, `ViewCardNumbersSheet`, `PaymentMethodBenefitsV2`, `UpsellThreeCardsSection`, `AIPaymentBalanceAndCharges`; native modules `BiltPushProvisioningModule`, `BiltAddToGooglePayActivity`, `IDIGoogleUtils` (Google Wallet, `PassThruCardDataFromApp`, `HasCardOptions`).

**Inferred lifecycle:** eligibility/readiness → application/waitlist → approval and offer acceptance → virtual card availability → physical card activation (`activate-tap`) → wallet push provisioning (Google Wallet; iOS equivalents **Unknown** in detail) → day-to-day controls, authorized users, offers/installments → replacement/upgrade/upsell. Sensitive card data is not fetched directly from the core API in plaintext; an authorization-token route plus VGS/Dyneti collection SDKs implies a vaulted, short-lived-token card-data flow.

**Unknown:** issuing partner API choreography, exact PAN retrieval policy, whether push provisioning is Visa/Mastercard tokenization via Cardless or Google Wallet pass-through, and the full iOS provisioning implementation.

### 4.4 Rewards, redemptions, and rituals

**Observed endpoints:**

- Core loyalty: `/loyalty/user`, `/loyalty/user/basic`, `/loyalty/profile`, `/loyalty/activities`, `/loyalty/activity`, `/loyalty/user/reward/activity?collapsed=true&states=PENDING&states=SPENDABLE&states=EXPIRED`, `/loyalty/points/conversion-rate?`, `/loyalty/referral-code`.
- Credits and escrow: `/loyalty/credits/instances`, `/loyalty/credits/instances/filter`, `/loyalty/credits/rent`, `/loyalty/credits/rent/purchase`, `/loyalty/escrow`, `/loyalty/escrow/claim`, `/loyalty/coupon-code`, `/loyalty/opportunities`.
- Wallets and partners: `/loyalty/wallet/credentials-catcher`, `/loyalty/wallet/exchange`, `/loyalty/wallet/memberships`, `/loyalty/partner/discover`, `/loyalty/partner/link`, `/loyalty/partner/opt-out`, `/loyalty/partner-link/`.
- Transfers: `/point-transfer/direct/`, `/point-transfer/direct/exchange`, `/point-transfer/direct/auto-exchange`, `/point-transfer/direct/detail`, `/point-transfer/direct/unlink`, `/point-transfer/login-form`, `/point-transfer/loyalty-partner/`, `/point-transfer/status-match/eligibility`, `/point-transfer/upgrade/eligibility`, `/point-transfer/upgrade/purchase`.
- Public reward pages/sections: `/rewards/partner/aer-lingus-aerclub`, `/rewards/partner/british-airways-executive-club`, `/rewards/partner/etihad`, `/rewards/partner/iberia-plus`, `/rewards/partner/jetblue`, `/rewards/partner/lufthansa`, `/rewards/partner/marriott-bonvoyr`, `/rewards/partner/united-mileageplus`, `/rewards/partner/virgin-red-direct`; `/rewards/redeem/gift-cards`, `/rewards/experiences`, `/rewards/dining`, `/rewards/fitness`, `/rewards/home`, `/rewards/home-delivery`, `/rewards/home-maintenance`, `/rewards/travel`.
- Referrals: `/benefits/card-referrals/summary`, `/bilt-card/offers/referral`, `/buying-power/referral`, `/buying-power/referrals/claim`, `/buying-power/referrals/count`, `/buying-power/referrals/link`, `/buying-power/referrals/status`, `/loyalty/user/reward/referrals`, `/public/loyalty/referral-code/lookup/`.
- Rent Day: `/rewards/rent-day/letters`; bundle modules `RentDayCountdownTile`, `RentDayDropsSdui`, `RentDayBenefitSets`; GraphQL fields such as `rentDayBenefitSets`, `rentDayTransferBonusBannerStart/End/Text`, `rentDayWarningSheet`, `showRentDayBenefitHeader`.
- Daily/gamified rewards: `DailyRewardsTab`, `RentFreeController`, `RentFreeRevealRoundScreen`, `RentFreePersistentLogo`, `RentFreePostGameVideoHero`, `RewardsRenewalPanel`.

**Reward mechanics observed in strings:**

- Activity states `PENDING`, `SPENDABLE`, `EXPIRED` imply delayed availability and expiry jobs.
- Bilt Cash expires 12 months after the month earned; redemption consumes closest-to-expiry amounts first.
- Escrow endpoints (`/loyalty/escrow`, `/loyalty/escrow/claim`) and `escrow.thunk.js` suggest conditional or delayed reward funding/claims, possibly for partner/referral/rent-linked credits. **Inferred; exact business rules Unknown.**
- Transfer-bonus and partner-link modules suggest time-bound conversion boosts and partner account linking with eligibility checks/upgrades.
- Referral endpoints track link, count, claim, status, and pending invites, implying multi-step anti-abuse and qualification checks.

**Inferred design:** points and Bilt Cash are separate ledgers with different earn rules, redemption rules, and expiry. Promotions are configuration-driven via GraphQL content and feature flags, letting the business run Rent Day, partner bonuses, and referral campaigns without a client release.

### 4.5 Neighborhood commerce and experiences

**Observed routes/modules:**

- Discovery: `/neighborhoods/search`, `/neighborhoods/search/nearby`, `/rewards/map`, `/rewards/merchant/`, `/merchant-rewards?`, `/merchant-groups/`, `/rewards/map/`, `/neighborhood/user/credits`, `/neighborhood-rewards-enrollment`, `/neighborhood-rewards-enrollment/card`.
- Vertical discovery: `/rewards/dining`, `/rewards/dining/mobile-checkout`, `/rewards/dining/mobile-checkout/api/otp-token`, `/rewards/fitness`, `/fitness/classes/nearby`, `/fitness/regions/nearby`, `/rewards/home`, `/rewards/home-services/other`, `/rewards/home-maintenance`, `/rewards/home-delivery`, `/rewards/pharmacy`.
- Offers/benefits: `/benefits/campaigns`, `/benefits/categories`, `/benefits/composite/display`, `/benefits/features`, `/benefits/location/register`, `/benefits/merchants/reason`, `/benefits/offers/display`, `/offers`, `/offers/search`, `/merchants`, `/merchants/bookings`.
- In-person/POS mechanics: `/pos/merchants/`, `/pos/check/`, `/pos/visits/`, `/pos/visits/orders/`, `/pos/order/`, `/pos/order/match`, `/pos/house-accounts/`, `/pos/house-accounts/authorized-users/`.
- Neighborhood Pass: `/v1/neighborhood-pass/apple-wallet-pass`.
- Bundle UI modules: `NeighborhoodHomeScreen`, `NeighborhoodCategoryScreen`, `NeighborhoodMapHeader`, `MerchantPdpScreen`, `MerchantSduiScreen`, "House Account", mobile checkout, location markers for dining/fitness/home-improvement/parking/pharmacy in `app.manifest`.

**Observed copy/domain logic:** House Account allows a member to charge visits at participating merchants; copy includes removal from a house account, revoked authorized users, a House Account review label, visit states `ONGOING` and `UPCOMING`, and order matching. The dining mobile checkout sends an OTP token, suggesting transaction authorization at checkout beyond static QR/location. Location registration (`/benefits/location/register`) implies geo-aware offer eligibility.

**Inferred model:**

```
Member ── Neighborhood Pass / card / mobile checkout ──> Merchant (POS or Tudo-like checkout)
   │                                                           │
   ├── location/registration + offer eligibility               ├── order/visit matching
   ├── points/cash earn + merchant-funded perk                 └── reconciliation & settlement
   └── discovery through map/category/SDUI content
```

This is effectively **card-linked offers + in-store checkout + merchant loyalty** in one surface. The merchant may not need new hardware if Bilt can match a card transaction, a house-account charge, or a mobile-checkout order.

### 4.6 Resident, home, lease, travel, and concierge surfaces

- **Lease/resident:** `LeaseSignScreen`, `/lease-management`, `/lease-sign`, `/resident/lease/`, `/resident/lease/document/`, `/resident/property-document/`, `/resident/feedback`, `/resident/connect`, `/resident-connections`, `/resident-loyalty/...`, lease renewal offer/selection, lease guest management, resident reviews.
- **Home and property:** `HomeMaintenanceScreen`, `BuildHome`/home services paths, `/rewards/home-maintenance`, `/property/access-control/intercom`, `/property/access-control/leases/`, `BrivoKeyCard`, `SchlageDoorCard`; smart access and service bookings appear as resident benefits.
- **Mortgage/home buying:** `/mortgage/...`, `BuyAHome`, `mortgage/features/property-risk`, property search/MLS-match/parse-link; public copy mentions UWM referral relationship (bundle disclaimer). These are adjacent homeowner monetization surfaces.
- **Travel:** `/rewards/travel`, `/rewards/travel/trips/flight/`, `/rewards/travel/trips/hotel/`, travel-advisor-portal host, `@biltorg/travel-core`, travel GraphQL fragments, partners. Travel is both redemption and booking commerce.
- **Concierge:** `ConciergeHostWrapper`, `biltorg_ConciergeScreen`, `fetchConciergeFeed`, `openConciergeInMessages`, `travelLandingConciergeService`, `conciergeBaseQuery`; packages `@biltorg/concierge-mobile`. Appears in-app messaging/concierge that can act on the member's behalf in trip-related contexts. Exact automation vs. human model **Unknown**.

---

## 5. Technical architecture

### 5.1 High-level topology

```mermaid
flowchart LR
  subgraph Client["Member clients"]
    RN["React Native / Expo app\nHermes HBC + JS OTA"]
    Web["Next.js web app\nVercel"]
    Wallet["Apple/Google Wallet\npasses & push provisioning"]
  end

  subgraph Edge["Edge / API"]
    API["api.biltrewards.com\napi.bilt.com"]
    Auth["OIDC / FusionAuth\ncode exchange + device tokens"]
    Flags["flags.bilt.com\nfrontend flags"]
    Content["GraphQL content/CMS\nfeature toggles, placements"]
  end

  subgraph Domain["Inferred domain services"]
    Housing["Housing payments\nrent / mortgage / HOA / autopay"]
    Ledger["Rewards ledger\npoints + Bilt Cash"]
    Cards["Card accounts\nissuer/servicer adapters"]
    Neigh["Neighborhood / POS\nmerchants, offers, house accounts"]
    Resident["Resident & property\nlease, reporting, access"]
    Travel["Travel & concierge\nbookings, partners"]
  end

  subgraph Partners["External specialists"]
    Fraud["Sardine, SEON, Alloy,\nSocure, NeuroID, reCAPTCHA"]
    KYC["Plaid, Finicity, Argyle,\nOneFootprint, MiSnap/Dyneti"]
    Vault["VGS card vault\nCardless / Mastercard"]
    Pay["Adyen 3DS, PayPal/Braintree,\nGoogle/Apple Pay"]
    Ops["Braze, FullStory, Sentry,\nStream Feeds, Livly"]
    Banks["Linked banks / mortgage\nservicers / property portals"]
  end

  RN --> API
  RN --> Auth
  RN --> Flags
  RN --> Content
  Web --> API
  Web --> Auth
  API --> Housing --> Banks
  API --> Ledger
  API --> Cards --> Vault
  API --> Neigh
  API --> Resident
  API --> Travel
  API --> Fraud
  API --> KYC
  API --> Pay
  API --> Ops
  Cards --> Wallet
  RN --> Wallet
```

### 5.2 Client platform (Android observed, iOS from shared Expo config)

| Area | Observed detail | Implication |
|---|---|---|
| Framework | React Native via Expo; project `BiltMobile` / `bilt-mobile`; app scheme `biltrewards`; `app.manifest` lists 328 modular assets | Cross-platform single codebase organized by feature/team |
| Base API | `https://api.biltrewards.com` in `app.config` | Mobile talks to public API domain, not environment-specific host in config |
| OTA updates | EAS project `88cc289b-0c24-41fb-8fe4-637f2bd88e6e`; update URL `https://u.expo.dev/...`; Android runtime `97325e9575b9787ebc3b7acee1d2108160f42758`; iOS runtime `0201232375329c8ce95ced86eb295128032b68ff` | JS/asset updates can ship independently of store binaries; requires strict signing/rollback governance |
| OTA policy | `cd-broadcast` standing continuous-deploy rule: `updateLocations: []`, `targetAttributes: {}`, release note describes silent all-user latest JS; code references `src/teams/platform/features/expo-update/helpers/types.ts` (`BiltExpoUpdateMetadata`) | Aggressive release model; potential supply-chain/blast-radius risk (assessment) |
| Bundle | Hermes HBC v99, 48,679,216 bytes, 176,824 functions, 196,681 exact strings | Large JS surface; string-table extraction is reliable for inventory, not control flow |
| Android package | `com.biltrewards.bilt`, version `4.210.0` (`179693842`), min SDK 32, target SDK 36 | Modern Android baseline; target SDK 36 suggests recent Play compliance |
| App linking | `MainActivity` exported with VIEW/BROWSABLE; Android `bilt.com/l*` HTTP/HTTPS intent filter autoVerify; iOS associated domains `applinks:bilt.com`, webcredentials for `dev.biltrewards.com`, `staging.biltrewards.com`, `www.bilt.com` | Deep links and passkey/web-credential associations across prod/staging; verify staging associations before launch |
| Permissions | Location, calendar, contacts, microphone, NFC, network state, AD_ID, internet; `READ_MEDIA_IMAGES` blocked; iOS privacy manifest declares UserDefaults, File Timestamp, System Boot Time, Disk Space reasons and no collected-data/tracking declarations | Broad native feature set; privacy manifest is only one disclosure layer, not proof of actual data practices |
| Modular features | `src/teams/member-marketplace`, `member-loyalty/features/storefront`, `payments/features/inn-pay`, `payments/features/split-over-time`, `mortgage/features/property-risk`, `platform/features/nfc`, `@biltorg/concierge-mobile`, `@biltorg/travel-core` | Team-aligned vertical slices with shared platform features |
| Native Bilt modules | `BiltDeviceKeyModule` (Keystore key/sign + Play Integrity attestation), `BiltPushProvisioningModule`, `BiltAddToGooglePayActivity`, `IDIGoogleUtils`, `BiltProveModule`, `LivlyTokenProviderPackage`, `BiltMiSnapModule`, `BiltCalendarModule`, `BiltFcmPushModule` | Native bridge is used for security-critical and hardware-adjacent flows |

### 5.3 Android component and surface observations

- **Component counts:** 93 declared components: 34 activities, 29 services, 11 receivers, 19 providers; **15 exported**, 68 not exported, 10 unknown.
- **Notable exported/entry surfaces:**
  - `MainActivity` with VIEW/BROWSABLE deep-link intent filter for Bilt URLs.
  - NFC HCE services named `AlAPDUService` and `JustinHceService` (service names observed in manifest facet; exact APDU/product role **Unknown** — do not assume payment-card emulation or transit use without runtime evidence).
  - `SwiftLane` component in manifest facet; role **Unknown**.
  - Exported components associated with Adyen/3DS, Plaid, and Firebase messaging.
- **Security interpretation (Inferred):** exported components are necessary for deep links, 3DS redirects, Plaid OAuth, and push, but each export widens the attack surface. Bilt's use of Keystore-backed device keys, Play Integrity, root blocking, and server-issued device tokens suggests these surfaces are intended to be defended server-side rather than by client trust alone. **Unknown:** actual validation of caller identity, intent extras, deep-link parameters, and redirect allowlists.

### 5.4 Third-party SDK and partner inventory (Observed presence)

| Category | Observed SDKs / services |
|---|---|
| Identity, fraud, risk | Sardine (native `com.sardine.ai.mdisdk`, `com.sardinesdk`), SEON, Alloy, Socure, NeuroID, reCAPTCHA Enterprise, Google Play Integrity, device-key/Keystore module, DBSC |
| Bank/data connectivity | Plaid, Finicity, Argyle, OneFootprint, Knot |
| Card data, KYC documents, 3DS | VGS (`@vgs/collect-react-native`), Dyneti (`@dyneti/react-native-dyscan-vgs`), MiTek MiSnap, Adyen Checkout 3DS2 `5.19.0` and related modules, Cardless SDK auth token |
| Messaging/engagement | Braze, Firebase Auth/Firestore/Messaging, Stream Feeds (`feeds.stream-io-api.com`), Livly (`connect-edge-api.livly.io`, `@lvble/sdk-react-native`, `@livly/access-rn`) |
| Commerce/checkout | Flex (`@flexapp/flex-checkout-react-native`), Afterpay, Cash App, PayPal/Braintree, Apple Pay, Google Pay, Toast, Square, Adyen (CSP origins; mobile Adyen modules) |
| Content/experimentation | Unleash (`flags.bilt.com/api/frontend`), GraphQL content/CMS, SDUI screens |
| Analytics/replay/telemetry | FullStory session replay, Sentry, Vercel analytics, Google Tag Manager, AppsFlyer, Bilt telemetry (`telemetry.bilt.com`) |
| Operations/other | Zendesk, `@bilt-native/prove`, `@bilt-native/push-provisioning`, `@bilt-native/misnap`, `@bilt-native/document-picker`, e-sign provider (Blue Moon per CSP), Google Maps, ML Kit Face Detection |

**Assessment:** the SDK stack is typical of a US fintech scaling fraud, KYC, support, and growth simultaneously, but it creates substantial third-party data-sharing, consent, and vendor-risk obligations. Each SDK should be treated as a data processor with purpose limitation, retention, and regional-transfer review.

### 5.5 Web stack and third-party boundaries

- **Marketing site:** Next.js/Turbopack deployed on Vercel; 55 JS chunks. Serves card, neighborhood, and other public pages.
- **Login/app shell:** Next.js immutable chunks; 112 unique chunks fetched. CSP `frame-src`/`child-src` origins include Plaid, Dyneti, VGS, ServisBot, Knot, Alloy, OneFootprint, Argyle, Finicity, Blue Moon, Sardine, Mastercard, RSA 3DS, Cardless, PayPal/Braintree, Adyen, Google Pay, Apple Pay, Toast, Square, Flex, Afterpay, Cash App, Socure, NeuroID, Unleash, and property/tenant portals. (The CSP header in the saved file is truncated; `connect-src` was not verified and must not be assumed from this artifact.)
- **Web/API split:** login chunks contain the auth exchange, client config, route table, feature flags, and many partner frames; domain APIs are called cross-origin to Bilt API hosts. The breadth of frame origins confirms that card application, bank linking, identity verification, and 3DS are embedded partner journeys rather than fully native Bilt-owned forms.

### 5.6 Backend and integration topology (Inferred)

- **API gateway/domain services:** `api.biltrewards.com` (mobile base) and `api.bilt.com` (web/other clients) front separate domains: housing payments, rewards/loyalty, card, neighborhood/POS, benefits/offers, properties/residents, mortgage, travel, referrals, and notifications.
- **Auth:** OIDC-style authorization service (FusionAuth-compatible flows) issuing access/ID/refresh tokens, with device token binding (`X-Bilt-Device-Token` / `VND.Bilt.deviceToken`) and Keycloak-style realm paths for account/session services. **Inferred** that mobile uses a BFF or token-exchange layer between OIDC and API; exact topology **Unknown**.
- **Content/configuration:** feature flags via Unleash and GraphQL content queries for editorial placements, Rent Day modules, wallet multipliers, Bilt Cash categories, partner content, and eligibility messaging. Observed GraphQL operations are overwhelmingly content/config, implying core money movement is REST-ish and server-authoritative. **Inferred.**
- **External integration hubs:** Plaid/Finicity/Argyle/OneFootprint for bank/income/payroll connectivity; Cardless/issuer for card accounts; VGS/Dyneti for card data; Adyen/PayPal/etc. for payments and 3DS; Sardine/SEON/Alloy/Socure/NeuroID for risk; Blue Moon for e-sign; Stream/Livly for feeds/access.
- **Unknown:** cloud provider, database/ledger engine, event bus, service mesh, data warehouse, job scheduler, custody of encryption keys, and whether Bilt runs its own ledger or relies on issuer/partner ledgers for card balances.

## 6. Domain model and ledger design

### 6.1 Bounded contexts

| Context | Core responsibility | Observed anchors |
|---|---|---|
| Identity & household | Member, auth, device binding, household members, authorized users | OIDC/FusionAuth exchange, `X-Bilt-Device-Token`, `/bilt-card/authorized-users/...` |
| Property & residency | Property/unit discovery, landlord/property-manager links, lease, out-of-network units, resident documents | `/properties/*`, `/property/*`, `/resident/*`, `/lease-*`, `/resident-connections` |
| Housing payments | Rent/mortgage/HOA payment intent, fee preview, autopay, split rent, tenant ledger, expected payment | `/payment/rent/*`, `/autopay/*`, `/rent-split/*`, `/mortgage/loans/payments/*`, `/payment/tenant-ledger` |
| Payment instruments | Linked bank, card, wallet, virtual account, third-party cards, external wallet links | `/payment-instruments`, `/payment-methods`, `/wallet/*`, `/payment/third-party-card/*` |
| Card | Application, products, card account, controls, sensitive-data token, installments, offers, upsells | `/bilt-card/*`, Cardless SDK token, VGS/Dyneti, push provisioning |
| Rewards & loyalty | Points, Bilt Cash, activity states, credits, escrow/claims, referrals, transfers, Rent Day | `/loyalty/*`, `/point-transfer/*`, `/benefits/*`, Rent Day modules |
| Neighborhood & commerce | Merchants, offers, map, house accounts, POS visits/orders, mobile checkout, dining/fitness/pharmacy | `/neighborhood*`, `/benefits/*`, `/pos/*`, `/merchant-rewards`, `/rewards/*` |
| Resident & home services | Lease management, renewals, home maintenance, access control, smart-home, reviews, feedback | `/resident/*`, `/rewards/home-*`, `/property/access-control/*`, Brivo/Schlage modules |
| Mortgage & home buying | Servicer connection, loan/claim, property search, property risk, home-buying funnel | `/mortgage/*`, `/properties/search`, `BuyAHome`, `mortgage/features/property-risk` |
| Travel & concierge | Flight/hotel booking, travel partners, concierge feed/messages | `/rewards/travel*`, operators in `/point-transfer/*`; `@biltorg/travel-core`, `ConciergeHostWrapper` |
| Growth & content | Feature flags, SDUI placements, Rent Day campaigns, referral content, offers display | Unleash, GraphQL content, `RentDayDropsSdui`, `MerchantSduiScreen` |
| Risk & trust | Device integrity, login signals, fraud, identity verification, document capture, reCAPTCHA | Sardine, SEON, Alloy/Socure/NeuroID, MiSnap/Dyneti, root detection |

### 6.2 Conceptual entity model (Observed vocabulary + Inferred structure)

```mermaid
erDiagram
  MEMBER ||--o{ DEVICE : "binds"
  MEMBER ||--o{ HOUSEHOLD_MEMBERSHIP : has
  HOUSEHOLD ||--o{ HOUSEHOLD_MEMBERSHIP : includes
  HOUSEHOLD ||--o{ HOUSING_OBLIGATION : owes
  PROPERTY ||--o{ UNIT : contains
  UNIT ||--o{ LEASE : "covered by"
  LEASE }o--|| HOUSEHOLD : "binds"
  PROPERTY ||--o{ PROPERTY_MANAGER_LINK : "managed via"
  HOUSEHOLD ||--o{ HOUSING_PAYMENT : makes
  HOUSING_PAYMENT }o--|| PAYMENT_INSTRUMENT : "funded by"
  HOUSING_PAYMENT ||--o{ PAYMENT_EVENT : "emits"
  HOUSING_PAYMENT ||--o{ REFUND_OR_REVERSAL : "may have"
  MEMBER ||--o{ CARD_ACCOUNT : owns
  CARD_ACCOUNT ||--o{ CARD_TOKEN : tokenizes_to
  HOUSEHOLD ||--o{ REWARD_ACCOUNT : owns
  REWARD_ACCOUNT ||--o{ REWARD_LOT : "holds (pending/spendable/expired)"
  REWARD_LOT ||--o{ REWARD_JOURNAL_ENTRY : "moved by"
  MEMBER ||--o{ REDEMPTION : initiates
  REDEMPTION }o--|| REWARD_ACCOUNT : debits
  MERCHANT ||--o{ OFFER : sponsors
  MERCHANT ||--o{ HOUSE_ACCOUNT : "offers credit"
  HOUSE_ACCOUNT ||--o{ POS_VISIT : "records"
  POS_VISIT ||--o{ POS_ORDER : contains
  MEMBER ||--o{ REFERRAL : generates
  REFERRAL }o--|| CAMPAIGN : "belongs to"
  MEMBER ||--o{ SUPPORT_SESSION : "may open"
```

**Key modeling observations:**

1. **The household, not only the member, is a first-class economic unit.** Rent split, authorized users, lease guests, resident connections, and household payment history all imply shared obligations with member-level permissions. **Inferred.**
2. **Housing obligations are external facts that must be verified and can change.** Properties, units, leases, property managers, and out-of-network units require evidence, lifecycle dates, and re-verification. Observed routes for lease extraction/upload (`/rent-credit-reporting/lease/extractor`, `/upload-url`) and property manager links support this.
3. **Payment instruments are polymorphic.** A housing payment can reference a bank account, Bilt Card, third-party card, virtual account, wallet link, check, or manual rail. Instrument capabilities (instant, recurring, fee, refundability, verification state) are as important as instrument type. **Inferred.**
4. **Rewards are not a single integer column.** Points, Bilt Cash, credits, escrow/claims, and partner transfers imply multiple reward asset classes with their own earn, expiry, funding, and redemption rules. **Observed + Inferred.**
5. **Merchant offers and POS orders are transaction sub-ledgers.** House accounts and orders require authorization, capture, settlement, reversal, and merchant reconciliation independent of card-network settlement. **Inferred.**

### 6.3 Housing-payment lifecycle

Observed status tokens (`DRAFT`, `SCHEDULED`, `SUBMITTED`, `PENDING`, `PENDING_REVIEW`, `PROCESSING`, `APPROVED`, `COMPLETED`, `PAID`, `FAILED`, `DECLINED`, `REJECTED`, `RETURNED`, `REVERSED`, `CANCELED`/`CANCELLED`, `EXPIRED`) are used across payment/reward contexts; the diagram below is a **reference reconstruction**, not Bilt's verified server state machine.

```mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> SCHEDULED: autopay / future date
  DRAFT --> SUBMITTED: confirm with fee preview
  SCHEDULED --> SUBMITTED: due or user-initiated
  SUBMITTED --> PENDING_REVIEW: risk / mismatch hold
  SUBMITTED --> PROCESSING: accepted by rail
  PENDING_REVIEW --> PROCESSING: cleared
  PENDING_REVIEW --> DECLINED: rejected
  PENDING_REVIEW --> CANCELED: user/ops cancels
  PROCESSING --> COMPLETED: rail settles & landlord credited
  PROCESSING --> PAID: member leg settled (provider-specific)
  PROCESSING --> FAILED: rail rejects
  PROCESSING --> RETURNED: ACH/bank return after posting
  COMPLETED --> REVERSED: correction / chargeback
  FAILED --> SCHEDULED: retry
  FAILED --> SUBMITTED: user retries new method
  SCHEDULED --> CANCELED: user cancels before send
  COMPLETED --> [*]
  RETURNED --> [*]
  REVERSED --> [*]
```

**BiltProtect branch (Observed copy, Inferred orchestration):**

1. Member confirms housing payment with linked bank account selected and sufficient funds verified.
2. Housing charge is processed on the Bilt Card (or housing credit line for eligible rent) and scheduled for payoff from the linked bank account within 24 hours.
3. If the bank debit succeeds, the housing balance is paid off; no interest/fee should accrue on housing if terms are met.
4. If the debit fails, observed copy says a `$50` fee is charged and the housing charge is carried on the credit line. The status may move to a failure/return state for the bank leg while the card obligation remains.
5. Mortgage variant: does not post to the Bilt Card line of credit; paid off from bank within 24 hours; statement credit can take up to 7 business days.

**Design requirements this implies (Inferred/recommended):**

- Separate **member leg**, **landlord/property leg**, **bank payoff leg**, and **card credit leg**; never represent a housing payment as one status.
- Idempotency keys on submit and per rail; immutable fee snapshot from `/payment/rent/fee-preview`; stored disclosure version.
- Effective payment limit and risk holds before disbursement; re-verification of linked bank account close to payday.
- Reversible ledger postings with explicit `RETURNED`/`REVERSED` reason codes and notification triggers.
- Autopay retry policy with grace-period communication and no silent double-debit.
- Read-model projections for tenant ledger, property-manager view, and member history (`/payment/history/v3`, `/payment/tenant-ledger`).

### 6.4 Rewards and Bilt Cash ledger: observed rules vs. reference design

**Observed facts:**

- Reward activity endpoint accepts states `PENDING`, `SPENDABLE`, `EXPIRED`.
- Bilt Cash expires 12 months after the month it was earned; redemptions consume closest-expiry amounts first.
- Redemption paths include rent credit (`/loyalty/credits/rent`, `/loyalty/credits/rent/purchase`), gift cards, travel, dining, fitness, experiences, and partner point transfers.
- Partner transfers have eligibility, link, exchange, auto-exchange, unlink, and upgrade states.
- Referral tracking includes code lookup, reward activity, claim, count, link, status, and pending invites.
- Escrow/claim endpoints exist for loyalty credits.
- Public page describes Housing-only vs. Flexible Bilt Cash modes and conversion `$30 Bilt Cash → 1,000 Bilt Points`.

**Reference ledger design (Inferred/recommended, not a claim about Bilt internals):**

Use an append-only, double-entry rewards sub-ledger. Never overwrite a balance directly.

| Concept | Purpose |
|---|---|
| `reward_account` | Owner (member/household) and asset class (`POINTS`, `BILT_CASH`, future credits) |
| `reward_lot` | Units from one earn event; stores `source_type`, `source_id`, `earned_at`, `expires_at`, `remaining`, `funding_party`, `state` |
| `reward_journal_entry` | Append-only debit/credit against account and lot; carries `reason`, `idempotency_key`, `correlation_id` |
| `reward_activity` | Member-facing projection with display state (`PENDING`, `SPENDABLE`, `EXPIRED`, reversed/clawed back) |
| `redemption` | Requested redemption, allocation across lots, state, fulfillment reference |
| `liability_account` | Accounting view of outstanding reward obligations by asset class/funding source |

**Canonical rules to make explicit:**

1. **Pending → spendable:** earned rewards post as `PENDING` with a `matures_at` date (e.g., after return window, payment settlement, referral qualification, or statement close). A scheduled job or event promotes eligible lots to `SPENDABLE`. Reversals before maturity cancel pending lots rather than creating a negative balance.
2. **Expiry:** lots expire at `expires_at`; closest-expiry-first redemption is deterministic if lots are ordered by `(expires_at, earned_at, lot_id)`. Expiry posts a debit to the lot and a credit to the liability/breakage account according to accounting policy.
3. **Clawback:** returned housing payment, refunded booking, canceled order, or fraudulent referral triggers a compensating journal entry; if units were already spent, define a clear negative-balance or debt policy.
4. **Idempotency:** every earn/redemption references a unique source event (e.g., `housing_payment_id + rule_version`) so retries cannot double-credit.
5. **Rule versioning:** earn rules (tier, multiplier, category, cap, funding source) are versioned at the time of transaction. Never recompute historical rewards from current config.
6. **Breakage/liability:** expired rewards are not revenue until accounting policy permits; Tudo should track outstanding KES liability continuously.
7. **Escrow/conditional credits:** model as restricted lots with conditions/expiry, not as immediately spendable balance.
8. **Dual-asset separation:** points and cash must never be silently interchangeable. Conversion is an explicit product rule with its own audit reason and cost/liability treatment.

```mermaid
sequenceDiagram
  participant M as Member app
  participant H as Housing service
  participant L as Rewards ledger
  participant J as Expiry/Rule worker

  M->>H: Submit rent payment (idempotency key)
  H->>H: Fee preview + risk + bank verification
  H-->>L: housing.payment.settled (source_id, rule_version)
  L->>L: Post PENDING lot(s) with expires_at
  J->>L: Promotion job at maturity
  L->>L: PENDING → SPENDABLE
  M->>L: Redeem (closest expiry first)
  L->>L: Debit lots, record allocation, emit redemption event
  J->>L: Expiry job
  L->>L: Debit expired lots, record breakage/liability movement
```

**Key unknowns:** whether Bilt holds points/cash in one ledger or separate ledgers; how funding/liability is accounted; award rules for pending-to-spendable timing; exact treatment of partial redemptions and expired-but-reversed earns; and whether Bilt Cash conversion is a true redemption or a promotional unlock.

---

## 7. API surface and data contracts

### 7.1 Observed conventions

- **Hosts:** `api.biltrewards.com` (mobile base), `api.bilt.com`, dev/staging variants, `flags.bilt.com`, `telemetry.bilt.com`, `travel-advisor-portal.api.bilt.com`, `app-distribution.bilt.is`.
- **Path style:** kebab-case resource segments, noun-first domain prefixes (`/bilt-card/...`, `/point-transfer/...`, `/rent-credit-reporting/...`), versioning in a few paths (`/payment/history/v3`, `/payment/rent/v2`, `/v1/neighborhood-pass/...`).
- **Client headers observed:** `Authorization: Bearer`, `X-Bilt-Device-Token`, `VND.Bilt.deviceToken`, `Bilt-Client-Name`, `Bilt-Client-Version`.
- **Query patterns observed:** filters in query strings, including repeated `states=PENDING&states=SPENDABLE&states=EXPIRED`, `collapsed=true`, `includeReceived=`, `partnerName=`, `merchantId=`, `tab=blade`, and a trailing `?` on `/loyalty/points/conversion-rate?`.
- **Error-like tokens observed:** `AGENT_REFERRAL_EXISTS`, `APPROVED_OFFER_EXPIRED`, `BENEFIT_EXPIRED`, `AUTHENTICATION_SESSION_EXPIRED`, `OS_ROOTED`.
- **Method/verb uncertainty:** HTTP methods are not reliably recoverable from the string table; do not assume GET/POST from path names alone. Treat endpoint lists as **route inventory**, not API documentation.

### 7.2 Endpoint catalog (Observed exact route strings; purpose Inferred)

#### Auth, identity, and risk

| Observed path | Inferred purpose |
|---|---|
| `/authorization/code-exchange`, `/login/code-exchange` | OIDC authorization-code exchange for web/app login |
| `/public/auth/sms` | SMS OTP request/verification, protected by reCAPTCHA Enterprise |
| `/public/auth/dbsc` | Device-bound session credential refresh/recovery |
| `/auth/seon-alt-verification` | SEON alternative verification/step-up challenge |
| `/bilt-card/fraud/sardine/login-signal` | Sardine device/login risk signal |
| `/bilt-card/fraud/on-call-flag` | Fraud on-call/incident flag for card flows |
| `/realms/BILT/account`, `/realms/BILT/bilt-sessions` | Keycloak-style account/session realm routes |
| `/flags.bilt.com/api/frontend` | Unleash frontend feature flags |

#### Housing, payments, and autopay

| Observed path | Inferred purpose |
|---|---|
| `/payment/rent`, `/payment/rent/v2`, `/payment/rent/v2/request/` | Rent payment creation/status |
| `/payment/rent/fee-preview`, `/payment/rent/fee-schedule`, `/payment/check/fee` | Pre-payment fee calculation and schedules |
| `/payment/rent/points` | Points/earn preview or points-related rent parameter |
| `/payment/effective-payment-limit` | Effective housing payment limit |
| `/payment/tenant-ledger`, `/resident/ledger/history` | Resident-visible ledger/history |
| `/payment/history/v3`, `/payment/authorization/history` | Payment and authorization history |
| `/payment/expected-ai-payment/latest`, `/payment/expected-ai-payment/history` | Predicted/upcoming AI housing payment view |
| `/payment/third-party-card`, `/payment/third-party-card/challenge/` | Third-party card linking/verification |
| `/payment-intent`, `/payment-overrides`, `/payment-instruments`, `/payment-methods` | Payment intent and instrument management |
| `/payments/scheduled`, `/payments/incomplete`, `/payments/restrictions` | Scheduled/incomplete payments and restrictions |
| `/autopay/configs`, `/autopay/list`, `/autopay-plans/contractual-payment`, `/payments/autopay`, `/payment/autopay`, `/property/rentals/autopay` | Autopay configuration and management |
| `/rent-split/choose-plan`, `/rent-split/plan-details`, `/rent-split/review`, `/rent-split/success` | Rent split plan selection, review, success |
| `/mortgage/loans/payments/`, `/mortgage/borrower/connection`, `/mortgage/borrower/claim`, `/mortgage/fee-schedule` | Mortgage servicing connection/payment/fees |
| `/utility-enrollments`, `/utility-enrollments/ssn-on-file` | Utility enrollment flow with SSN-on-file referencing |
| `/rent-credit-reporting/user/opt-in`, `/rent-credit-reporting/payment/history`, `/rent-credit-reporting/lease/extractor` | Rent reporting opt-in, history, lease extraction |
| `/wallet/cash-app/link-requests`, `/wallet/cash-app/linked-account`, `/wallet/link`, `/wallet-payment-config` | External wallet linking/payment config |

#### Property, resident, and lease

| Observed path | Inferred purpose |
|---|---|
| `/properties/search`, `/properties/address-search`, `/properties/parse-link`, `/properties/detail`, `/properties/mls-match`, `/properties/selections` | Property discovery/link parsing/match |
| `/property/out-of-network-unit`, `/property/out-of-network-unit/property-manager` | Out-of-network property setup and manager linkage |
| `/property-manager/address`, `/property-manager` | Property manager lookup/flow |
| `/resident/connect`, `/resident-connections`, `/resident/unit`, `/resident/lease/`, `/resident/lease/document/`, `/resident/property-document/` | Resident connection, unit, lease/document access |
| `/resident/feedback`, `/resident/reviews/` | Feedback and reviews |
| `/lease-guests`, `/lease-application/`, `/resident-loyalty/lease-renewal/offer`, `/resident-loyalty/lease-renewal/selection` | Lease guests, applications, renewal offers |
| `/property/access-control/leases/`, `/property/access-control/intercom` | Access control per lease/intercom |

#### Card and benefits

| Observed path | Inferred purpose |
|---|---|
| `/bilt-card/card-application`, `/bilt-card/card-application/readiness`, `/bilt-card/card-application/waitlist` | Card application, eligibility/readiness, waitlist |
| `/bilt-card/card-products`, `/bilt-card/cards`, `/bilt-card/account/attributes` | Product catalog, cards, account attributes |
| `/bilt-card/cards/activate-tap`, `/bilt-card/cards/sensitive/authorization-token` | Tap activation; short-lived authorization token for sensitive card data |
| `/bilt-card/cardless/sdk/auth/token` | Cardless SDK authentication token |
| `/bilt-card/authorized-users/invitations/*` | Authorized user invitations (sent/received/pending) |
| `/bilt-card/installments/offers`, `/plans`, `/preferences` | Installment offers/plans/preferences |
| `/bilt-card/point-accelerator/summary`, `/bilt-card/upsells/`, `/bilt-card/penthouse-invites/` | Point accelerator, upsell, invite campaigns |
| `/bilt-card/offers/referral`, `/benefits/card-referrals/summary` | Card referral offers/summary |
| `/bilt-card/knot-link-card?merchantId=` | Knot merchant-card linking |
| `/benefits/campaigns`, `/benefits/categories`, `/benefits/composite/display`, `/benefits/features`, `/benefits/location/register`, `/benefits/merchants/reason`, `/benefits/offers/display`, `/benefits/screens` | Benefit catalog, eligibility, display composition, location registration |

#### Rewards, loyalty, and transfers

| Observed path | Inferred purpose |
|---|---|
| `/loyalty/user`, `/loyalty/user/basic`, `/loyalty/profile` | Loyalty profile |
| `/loyalty/activities`, `/loyalty/activity`, `/loyalty/user/reward/activity?...states=PENDING&states=SPENDABLE&states=EXPIRED` | Activity/ledger views with state filters |
| `/loyalty/points/conversion-rate?` | Point conversion rate lookup |
| `/loyalty/credits/instances`, `/filter`, `/loyalty/credits/rent`, `/loyalty/credits/rent/purchase` | Credit instances; rent credits/purchase |
| `/loyalty/escrow`, `/loyalty/escrow/claim`, `/loyalty/coupon-code`, `/loyalty/opportunities` | Escrow/claimable rewards/coupons/opportunities |
| `/loyalty/partner/discover`, `/link`, `/opt-out`, `/loyalty/partner-link/`, `/loyalty/exchange-engage-token` | Partner discovery/linking/opt-out and engagement token |
| `/loyalty/wallet/exchange`, `/loyalty/wallet/memberships`, `/loyalty/wallet/membership/`, `/loyalty/wallet/credentials-catcher` | Partner wallet/membership credentials and exchange |
| `/loyalty/referral-code`, `/loyalty/user/reward/referrals`, `/public/loyalty/referral-code/lookup/` | Referral code and reward tracking |
| `/point-transfer/direct/`, `/exchange`, `/auto-exchange`, `/detail`, `/unlink`, `/login-form`, `/loyalty-partner/`, `/status-match/eligibility`, `/status-match/details`, `/upgrade/eligibility`, `/upgrade/purchase` | Direct point transfer lifecycle with partner matching/upgrades |
| `/buying-power/referral`, `/referrals/claim`, `/referrals/count`, `/referrals/link`, `/referrals/status` | Referral program for buying-power product |
| `/rewards/partner/{slug}` (e.g., airline/hotel programs), `/rewards/redeem/gift-cards`, `/rewards/experiences`, `/rewards/rent-day/letters` | Partner landing/redemption and Rent Day content |

#### Neighborhood, POS, offers, and merchant

| Observed path | Inferred purpose |
|---|---|
| `/neighborhoods/search`, `/neighborhoods/search/nearby`, `/rewards/map`, `/rewards/map/` | Neighborhood/merchant map discovery |
| `/neighborhood-rewards-enrollment`, `/neighborhood-rewards-enrollment/card`, `/neighborhood/user/credits` | Enrollment and neighborhood credits |
| `/merchants`, `/merchants/`, `/merchants/bookings`, `/rewards/merchant/`, `/merchant-rewards?`, `/merchant-groups/` | Merchant catalog, booking, rewards |
| `/pos/merchants/`, `/pos/house-accounts/`, `/pos/house-accounts/authorized-users/` | POS merchant and house-account management |
| `/pos/order/`, `/pos/order/match`, `/pos/visits/`, `/pos/visits/orders/`, `/pos/visits?visitStatus=ONGOING&visitStatus=UPCOMING`, `/pos/checks/` | POS order/visit/check lifecycle |
| `/rewards/dining/mobile-checkout`, `/rewards/dining/mobile-checkout/api/otp-token`, `/rewards/dining/cart?` | Dining cart/mobile checkout with OTP token |
| `/fitness/classes/nearby`, `/fitness/regions/nearby`, `/rewards/fitness`, `/rewards/pharmacy` | Nearby fitness/pharmacy verticals |
| `/v1/neighborhood-pass/apple-wallet-pass` | Apple Wallet neighborhood pass |

#### Travel and home services

| Observed path | Inferred purpose |
|---|---|
| `/rewards/travel`, `/rewards/travel/trips/flight/`, `/rewards/travel/trips/hotel/`, `/rewards/travel?tab=blade` | Travel landing and trip management |
| `/rewards/home`, `/rewards/home-delivery`, `/rewards/home-maintenance`, `/rewards/home-services/other` | Home services and delivery |
| `/rewards/rent-day/letters` | Rent Day content/letters |

### 7.3 GraphQL and content-configuration surface

The Hermes string table yielded **145 named GraphQL operations**. Nearly all observed operations are content, placement, eligibility, or configuration reads rather than core money movement. Representative observed operations and fields:

| Operation / field | Inferred role |
|---|---|
| `GetAllFeatureToggles` / `allFeatureToggles` | Server-driven feature flags/content toggles |
| `BiltCashCategoriesQuery`, `BiltCashRedemptionsQuery`, `EarnBiltCashQuery`, `BiltCashIneligibilityMessagesQuery` | Bilt Cash category/redemption/earn/ineligibility content |
| `RentDayBenefitSets`, `allRentDayModules`, `allRentDayOffers`, `RentDayBenefitSets` | Rent Day campaign/module/offer configuration |
| `RentCredit` | Rent-credit content/offer data |
| `ReferralContentQuery`, `...ReferralCampaignPointsBlockFields` | Referral page and points-block content |
| `WalletMultipliersQuery` (fields such as `cardBrand`, `cardProduct`, `items`, `multiplier`) | Card-linked wallet multiplier display |
| `ThirdPartyCardsBlockedListQuery` / `propertiesBlockThirdPartyCard` | Eligibility restrictions for third-party card linking |
| Card product/brand/merchant/travel/benefit queries and `carRentalCheckoutDisclaimer(filter: ...)`, `FlightAirlineCreditDisclaimer`, `awardPricingIsRentDay` | Editorial/pricing/disclaimer content for card and travel surfaces |

**Inference:** Bilt favors GraphQL for content-driven UI and configuration, while transactional flows are domain REST resources. That is a sensible split: content can change rapidly via CMS/flags; financial mutations remain explicit, auditable resource endpoints.

### 7.4 Data-contract vocabulary observed in the Hermes bundle

The following identifiers are **client/app/GraphQL vocabulary**, not a guaranteed REST JSON schema. They are still valuable because they reveal the domain fields Bilt's client expects.

| Domain | Observed field/string vocabulary |
|---|---|
| Housing/payment | `amountDue`, `amountBreakdown`, `paymentBreakdown`, `feeAmount`, `feeSchedule`, `feeSource`, `monthlyRent`, `monthlyRentAmountCents`, `housingPayment`, `housingPaymentInCurrentPeriod`, `paymentAmount`, `paymentDate`, `autopayConfig`, `autopayStatus`, `creditAvailable`, `creditValue`, `paymentInstrument`, `paymentMethod`, `cardId`, `bankAccountId`, `isDefault`, `isDefaultBankRetryBlocked`, `isPrimaryLeaseholder`, `leaseId`, `memberId` |
| Payment instruments | `accountNumberToken`, `accountNumberConfirmationToken`, `last4`, `last4Digits`, `cardBrand`, `cardLast4`, `cardId`, `bankAccountId`, `routingNumber`-adjacent fields, `accountNumberValid` |
| Rewards | `biltCashAmount`, `biltCashBalance`, `cashAmount`, `creditAmount`, `points`, `creditValue`, `multiplier`, `earned`, `redeemed`, `expirationDate`, states `PENDING`, `SPENDABLE`, `EXPIRED` |
| Merchant/POS | `visitStatus` (`ONGOING`, `UPCOMING`), house-account authorized users, order match, merchant ID, check/order references |
| Identity/property | `memberIdSelector`, `isPrimaryAdult`, `isPrimaryApplicant`, `isPrimaryGuest`, `isPrimaryHome`, `isPrimaryLeaseholder`, property/unit/lease references |

**Security note:** tokenized references (`accountNumberToken`, `accountNumberConfirmationToken`) and a dedicated `sensitive/authorization-token` route imply that raw account/card numbers are not meant to live in ordinary client state. Any Tudo design should follow that principle from day one.

### 7.5 Reference sequence: housing payment + reward posting (Inferred)

```mermaid
sequenceDiagram
  participant App as Client
  participant API as API gateway
  participant Pay as Housing/payment service
  participant Risk as Risk/fraud
  participant Rail as Bank/rail adapter
  participant Card as Card/ledger adapter
  participant Rew as Rewards ledger
  participant Prop as Property/tenant ledger

  App->>API: Create payment intent (idempotency key)
  API->>Pay: Validate property/lease/amount
  Pay->>Pay: Fee preview (method, rail, amount)
  Pay->>Risk: Check device, velocity, bank/account status
  Risk-->>Pay: Allow / step-up / decline
  Pay->>Rail: Debit linked bank / schedule settlement
  Pay->>Card: Process housing charge / payoff instruction
  Rail-->>Pay: Settlement / return event
  Pay->>Prop: Post tenant/property ledger entry
  Pay->>Rew: Emit housing.payment.settled
  Rew->>Rew: Create pending lots; later promote/expire
  Pay-->>App: Status + receipt + reward estimate
```

### 7.6 Contract unknowns

- HTTP methods, request/response envelopes, pagination, sorting, rate limits, idempotency headers, and error schemas.
- Whether housing rewards are computed server-side at payment creation, settlement, or statement close; timing of PENDING → SPENDABLE.
- Whether Bilt Cash conversion consumes Bilt Cash immediately or reserves it until statement credit posts.
- Webhook/event contracts for payment returns, chargebacks, card authorization, POS order capture, or referral qualification.
- Data-residency, retention, and deletion behavior.
- OpenAPI/GraphQL schema access is not present in the static artifacts.

## 8. Security, fraud, privacy, and compliance

### 8.1 Identity and session security

**Observed:**

- OIDC/FusionAuth-style authorization-code flow with code-exchange routes and PKCE parameters.
- Access, ID, and refresh tokens; `Authorization: Bearer`; device token headers (`X-Bilt-Device-Token`, `VND.Bilt.deviceToken`); client identity headers (`Bilt-Client-Name`, `Bilt-Client-Version`).
- `isAuthenticated` stored in `localStorage` with Redux Persist, plus `withXSRFToken` handling.
- SMS auth protected by reCAPTCHA Enterprise.
- DBSC refresh endpoint (`/public/auth/dbsc`) and token-expiry utilities (`isTokenExpired.js`, "DBSC refresh recovery" strings).
- Keycloak-style `/realms/BILT/account` and `/realms/BILT/bilt-sessions` paths.

**Assessment (Inferred):**

- The design separates short-lived access tokens, refresh/session credentials, and device-bound tokens. DBSC naming is consistent with device-bound session credentials intended to limit stolen-cookie/token replay, though exact browser/device protocol support is **Unknown**.
- Persisting auth state in `localStorage` is common for SPAs but raises XSS blast radius. If refresh tokens or long-lived credentials touch web-accessible storage, CSP and dependency hygiene become critical. Bilt's CSP restricts frames but `connect-src` was not verified from the saved artifact; Tudo should enforce a strict allowlist and consider HttpOnly, Secure, SameSite cookies for web sessions.
- Mobile local storage uses Keystore-backed encryption (`secureTokenStore`, `KeystoreAESGCM`, `KeystoreRSAECB`), which is materially stronger than plain AsyncStorage. **Unknown:** exact key attestation, biometric binding, and whether tokens survive backup/restore.

### 8.2 Device integrity and app hardening

**Observed:**

- `BiltDeviceKeyModule` (native, Android Keystore-backed key generation/signing, `attestOnLane`, Play Integrity attestation).
- Root detection and hard block copy: "For security purposes, you may not use the Bilt app with a rooted device"; error/flag `OS_ROOTED`, `isRooted`.
- Screen-capture prevention strings.
- Secure token storage with Keystore AES-GCM and RSA-ECB labels.
- Device key diagnostics / attestation flows.
- App bundle contains client-embedded third-party keys/tokens (e.g., monitoring/feature-flag clients) that are not server secrets; they must not be treated as confidential. Values are redacted from this report.

**Risks / gaps to verify:**

| Risk | Why it matters | Observed mitigation | Unknown / Tudo lesson |
|---|---|---|---|
| Rooted/jailbroken devices | Hook tooling, token extraction, overlay fraud | Root block with explicit message | Bypassability unknown; server should require Play Integrity/App Attest verdict for sensitive actions, not only client boolean |
| OTA JS update compromise | `cd-broadcast` silent all-user JS updates could alter payment or display logic without store review | Expo/EAS runtime versioning | Verify EAS code signing, staged rollout, kill switch, approval audit, rollback, and server-side enforcement for critical rules |
| Deep links | Exported `MainActivity` accepts `bilt.com/l*` and custom scheme; malicious links can phish or misroute auth callbacks | Verified App Links / associated domains | Validate every parameter server-side; never carry bearer tokens in deep links; use universal links and allowlisted redirect URIs |
| Exported components | 15 exported components for 3DS, Plaid, Firebase, deep links | Necessary for partner SDKs | Enforce caller/permission checks, validate intent extras, keep SDKs patched |
| Client-embedded config | Bundle reveals internal routes, hosts, flags, feature names | None (inherent to client apps) | Do not place secrets or authorization decisions in client config; rate-limit and authenticate every route |
| Screenshot/screen recording | Sensitive card/PII exposure | Screen-capture prevention strings | Apply to sensitive screens only; do not rely on it for security |

### 8.3 Fraud, KYC, and identity stack

| Layer | Observed partners/mechanisms | Inferred role | Tudo lesson |
|---|---|---|---|
| Bot/abuse | reCAPTCHA Enterprise on SMS auth | OTP/SMS abuse prevention | Pair with phone-number reputation, rate limits, SIM-swap checks |
| Login/device risk | Sardine (`/bilt-card/fraud/sardine/login-signal`; native SDK), SEON (`/auth/seon-alt-verification`) | Device fingerprint, login anomaly, alternative verification | Risk-score every sensitive action; step-up rather than blunt lockout |
| Identity/credit | Alloy, Socure, NeuroID, OneFootprint (CSP origins/SDK strings) | Onboarding decisioning, identity verification, behavioral signals | Compose vendors behind one decision API; record consent and reason codes |
| Document/ID capture | MiTek MiSnap (`BiltMiSnapModule`, `@bilt-native/misnap`), Dyneti DyScan (`@dyneti/react-native-dyscan-vgs`) | ID/document/lease capture and quality checks | Offline-capable capture, liveness, tamper detection, encrypted upload |
| Bank/income | Plaid, Finicity, Argyle, OneFootprint | Account linking, balance/income/employment verification | Prefer direct M-Pesa/bank APIs where available; otherwise aggregator with least data |
| Card data | VGS (`@vgs/collect-react-native`), Dyneti, `sensitive/authorization-token`, Cardless SDK token | Vaulting/tokenization, short-lived access to PAN | Never let PAN/CVV touch Tudo servers or logs; tokenize at capture |
| 3DS/payments | Adyen Checkout 3DS2 `5.19.0`, PayPal/Braintree, Cardless, Mastercard | SCA/3DS, checkout, card account servicing | Partner-led card issuance should bring 3DS and tokenization |
| Session replay | FullStory | UX replay/analytics | Mask all financial/PII fields by default; obtain consent; exclude card and auth screens |
| Telemetry | Sentry, telemetry.bilt.com, Braze, AppsFlyer, GTM | Crash/error/analytics/engagement/attribution | Data map, purpose limitation, retention, and vendor due diligence |

**Assessment:** Bilt's approach is defense-in-depth through many specialists rather than a single monolithic fraud engine. The downside is vendor sprawl and data-sharing complexity. Tudo should define a small set of **risk decision points** (signup, housing verification, payment method link, housing payment submit, reward redemption, merchant payout, card tokenization) and route them through one internal risk/orchestration layer so vendors are replaceable and audits are consistent.

### 8.4 Payment and card security observations

- **Card data minimization:** a dedicated sensitive-data token route plus VGS/Dyneti suggests PAN/CVV are collected in a controlled component and replaced with tokens. **Observed presence; exact data flow Unknown.**
- **Push provisioning:** `BiltPushProvisioningModule`, `BiltAddToGooglePayActivity`, and `IDIGoogleUtils` (`GoogleWallet`, `PassThruCardDataFromApp`, `HasCardOptions`) show native Google Wallet provisioning. This requires issuer/scheme tokenization (token requestor ID, card art, eligibility) and careful handling of opaque wallet payloads.
- **NFC/HCE:** `AlAPDUService`, `JustinHceService`, and `platform/features/nfc` show native NFC capabilities. The exact role is **Unknown**; do not label the app as a tap-to-pay card emulator without runtime proof. `activate-tap` is likely card activation for contactless, not card emulation.
- **3DS:** Adyen 3DS2 libraries plus 3DS CSP origins support strong customer authentication for card-not-present transactions.
- **Exported components and deep links:** see §8.2. Financial actions must be authorized by server-side state and device-bound tokens, not by an exported activity or deep link.
- **Reconciliation:** payment, loyalty, and POS endpoints imply multiple ledgers (bank rail, card, rewards, merchant settlement). Reconciling these is an operational security control as much as an accounting one.

### 8.5 Privacy and data protection

**Observed data-touch signals:**

- Permissions in config: location, calendar, contacts, microphone, NFC, network state, advertising ID (`AD_ID`), internet; `READ_MEDIA_IMAGES` blocked.
- iOS privacy manifest declares reasons for UserDefaults, file timestamp, system boot time, and disk space access, and declares **no collected data types and no tracking** in that manifest. This is only the app's declared manifest and does **not** prove that third-party SDKs collect no analytics or marketing data.
- Partner frame origins and SDKs cover identity, banking, payroll, card vaulting, checkout, e-signature, support, crash reporting, session replay, engagement, and attribution. These imply transfers of personal and financial data to processors.
- Bundle contains requests for rental/property data, lease documents, SSN-on-file flags, bank tokens, income/employment data, contacts/calendar (likely for home/rent reminders or service booking), precise location (neighborhood/recommended offers), and NFC.

**US regulatory context (Inferred, needs counsel):** Bilt's products plausibly touch GLBA privacy/safeguards, FCRA/rent-reporting and credit-account rules, Regulation E/Reg Z depending on product structure, state privacy laws (e.g., CCPA/CPRA), consent requirements for session replay, and card-network/PCI obligations. This report does not verify Bilt's specific compliance status.

**Kenya/East Africa context for Tudo (planning checklist, not legal advice — validate with Kenyan counsel):**

| Area | Likely obligation / consideration | Product implication |
|---|---|---|
| Data protection | Kenya Data Protection Act, 2019; ODPC registration where applicable; lawful basis, purpose limitation, data minimization, data subject rights, DPIA for high-risk processing, cross-border transfer safeguards | Consent and privacy notices at collection; data map and retention schedule; local/regional hosting option; DPIA for location, spend graph, and AI profiling |
| Payments | National Payments System Act and CBK payment-service licensing/authorization; agent and merchant rules; safeguarding of customer funds; card scheme and PCI DSS rules | Partner with licensed PSP/bank for wallet/safeguarding and card issuance; do not commingle reward liability with customer funds |
| Digital credit (if added later) | CBK digital credit provider licensing and consumer-protection/credit-reporting rules | Keep TudoPoints as loyalty currency, not credit or deposit; do not offer credit lines without a licensed partner and explicit disclosures |
| Credit reporting (if added later) | Credit Reference Bureau regulations and data-subject dispute rules | Rent reporting only with explicit opt-in and verified data quality |
| AML/CFT & KYC | Proceeds of Crime and Anti-Money Laundering Act and subsidiary rules; risk-based KYC/CDD, sanctions/PEP screening, suspicious-transaction reporting where applicable | Merchant onboarding/KYC, payout limits, source-of-funds checks for high-risk flows, transaction monitoring |
| Consumer protection | Clear pricing, fees, dispute handling, fair marketing, terms in plain language; avoid unfair gamification | Fee preview before every payment; no hidden spread; transparent point value/expiry; complaints process |
| Mobile money fraud | SIM swap, social engineering, agent collusion, reversal/chargeback abuse | Fresh auth/step-up for payout or number change; hold windows; beneficiary allowlists |
| Privacy of neighbor data | Aggregated spend analytics could reveal health, religion, politics, or household abuse | k-anonymity, differential privacy, no raw peer-level views, opt-in and opt-out |
| E-signature/records | Electronic transactions and records laws; consent to electronic disclosures | Audit trail, signer intent, retention, immutable document hashes |

### 8.6 Threat model for a Bilt-like system (and Tudo controls)

| Threat | Example | Controls to require |
|---|---|---|
| Account takeover | Credential stuffing, OTP phishing, SIM swap | Passkeys/device binding, risk-based step-up, SMS limits, session revocation, anomalous-device holds |
| New-device/session theft | Stolen bearer token replayed | Short-lived tokens, refresh rotation, device-bound keys, Play Integrity/App Attest, impossible-travel detection |
| Housing-payment fraud | Synthetic lease, stolen bank/card, paying an unrelated landlord | Property/lease verification, name/account matching, ownership/manager verification, velocity and amount limits, first-payment cooling period |
| Insufficient-funds abuse | Bank debit fails after housing credit is posted | Pre-check balance/account status, 24-hour payoff window, explicit `$50`-equivalent fee disclosure, negative-balance controls, retry policy |
| Merchant collusion | Fake QR receipts, self-dealing, refund abuse to farm points | Signed QR/payment tokens, OTP at checkout, receipt matching, device/location binding, merchant risk scoring, payout holds, refund clawbacks |
| Location/referral gaming | Mock GPS, bulk referrals, duplicate identities | Server-side geovelocity checks, attestation, graph analysis of referral rings, qualification windows, point clawback |
| Reward ledger abuse | Double-post on retries, negative balance, expired-lot replay | Idempotent source keys, double-entry ledger, invariants, lot-level expiry, admin action audit, reconciliation jobs |
| OTA/supply-chain | Compromised JS update or third-party SDK | Code signing, staged rollout, SBOM, dependency review, server-side business rules, emergency kill switch |
| Privacy breach via analytics | Session replay or logs capture card/PII | Client-side masking, allowlisted event schema, log scrubbing, vendor data-processing agreements, access review |
| Insider/admin abuse | Manual reward adjustments or data lookup | Maker-checker, least privilege, immutable audit logs, PII redaction, break-glass procedures |

---

## 9. UX and growth mechanics

### 9.1 Growth loops

**Loop A — Housing activation loop (Inferred from product):**

```
Rent/mortgage need → verify property/lease → link bank or card → pay housing fee-free
  → earn points/cash → see "you saved/earned" → return next month → add autopay
  → invite roommates/household → more verified housing volume
```

**Loop B — Everyday spend loop:**

```
Open card / link third-party card → spend at everyday categories
  → multiplier or Bilt Cash → unlock higher housing multiplier or transfer bonus
  → redeem for travel/rent/neighborhood perks → justify keeping card top-of-wallet
```

**Loop C — Neighborhood density loop:**

```
Member goes nearby → sees merchant perk/points → pays via card, house account, or mobile checkout
  → merchant gets attributed demand → funds stronger offer / joins neighborhood pass
  → more member value → more local spend → better merchant economics
```

**Loop D — Ritual/notification loop:**

```
1st of month Rent Day → countdown, drops, benefit sets, transfer bonus
  → urgency to pay/use card → social/email notifications → habit anchored to rent cycle
  → daily rewards/games fill between-paycheck engagement
```

**Loop E — Referral loop:**

```
Member sees offer → shares code/link → friend signs up and qualifies
  → reward pending until qualification → both sides paid after conditions met
  → abuse checks and claim states protect economics
```

### 9.2 Lifecycle stage → mechanism → Tudo translation

| Stage | Bilt mechanism (Observed/Inferred) | Tudo opportunity |
|---|---|---|
| Acquire | Rent Day, referrals, card page, neighborhood offers, property-manager channel | Landlord/property-manager “Tudo Home” onboarding; referral tied to first verified rent/utility payment; neighborhood launch ambassadors |
| Activate | Verify housing, link bank, first rent payment, BiltProtect, card readiness/waitlist | Guided rent/utility setup in under 10 minutes; first payment fee preview; immediate receipt and points preview; no credit-card requirement |
| Habit | Autopay, expected payment reminders, Rent Day, daily rewards, dining/fitness map | Monthly bill cycle, M-Pesa standing instructions, utility autopay, “1st of month” household rewards moment, recurring merchant perks |
| Monetize | Interchange, annual fees, merchant offers, travel redemption, installments | Merchant-funded offers, card interchange via partner, premium household/AI subscription, utility service fees where lawful, travel/experiences later |
| Expand | Rent split, authorized users, lease management, home services, mortgage, concierge | Household members, split payments, document vault, home services marketplace, AI household assistant |
| Refer | Referral codes, statuses, claims, pending invites | Household/neighbor referrals with anti-abuse; rewarding verification milestones rather than raw signups |
| Retain | Pending/redeemable points, transfer bonuses, status/tier upsells, neighborhood pass | Clear KES balance, expiry warnings, auto-redemption for rent/utilities, tiered neighborhood perks |

### 9.3 Rituals and gamification observed

- **Rent Day:** monthly event anchored to the rent cycle; modules include countdown tile, drops via SDUI, benefit sets, transfer-bonus banners, warning sheets, and letters. **Observed; exact offers vary and are unknown.**
- **Daily rewards / RentFree game:** `DailyRewardsTab`, `RentFreeController`, round reveal screens, persistent logo, post-game video, renewal panel. Suggests an interactive game/reward ritual, possibly with branded/celebrity video. **Observed modules; mechanics Unknown.**
- **Referrals:** link/count/claim/status flow with pending referrals. **Observed.**
- **Card tiers and upsells:** `UpsellThreeCardsSection`, card application, penthouse invites, point accelerator, installment offers. **Observed; targeting logic Unknown.**
- **Neighborhood Pass:** Apple Wallet pass endpoint plus enrollment. **Observed.** Likely a membership credential/card in wallet for local perks.
- **House Account:** merchant credit/charge account with authorized users and visit tracking. **Observed.** Creates a frictionless repeat-purchase surface beyond card networks.
- **Mobile checkout/OTP:** in-app dining checkout with cart and OTP token. **Observed.**
- **Concierge:** in-app messaging-style concierge feed/host. **Observed; automation vs. human model Unknown.**

**Risk warning (Inferred):** mixing credit products with chance-based games, drops, and limited-time transfer bonuses invites regulatory and consumer-protection scrutiny (sweepstakes/gambling, UDAAP-style fairness, credit marketing rules). Tudo should keep rituals deterministic, disclose odds/terms if any randomized element exists, avoid pressure tied to essential rent/utility payments, and never make reward loss feel punitive.

### 9.4 UX patterns worth copying — and anti-patterns to avoid

**Copy:**

1. **Fee preview before confirm** (`/payment/rent/fee-preview`): user sees total, fees, and reward estimate before committing.
2. **State-rich activity feed:** pending vs spendable vs expired; closest-expiry consumption; clear reasons for ineligibility.
3. **Housing as hero:** rent amount, due date, autopay, and payment status are first-class, not buried inside a card statement.
4. **Progressive verification:** user can explore property/rent, then complete bank/card/KYC steps as needed.
5. **Contextual offers:** benefits tied to map, category, and location rather than generic banner ads.
6. **Explain rewards:** multiplier and “how to unlock” messages reduce confusion between points and cash.
7. **Card art/status moments:** activation, tap-to-add-wallet, and delivery tracking reduce time-to-first-spend.
8. **Trust surfaces:** receipts, ledger/history, dispute/help paths, and explicit fee explanations.

**Avoid / adapt for Tudo:**

- **Opaque point valuation:** Bilt points vary by redemption; TudoPoints at KES 1 parity should state value plainly in KES everywhere.
- **Expiry traps:** 12-month cash expiry is defensible for liability control, but Tudo should send pre-expiry reminders and auto-apply near-expiry points to rent/utility bills where possible.
- **Aggressive gamification of essential payments:** rent is not a game; keep rewards additive and never delay rent posting for game participation.
- **Multi-product upsell overload:** Bilt's `UpsellThreeCardsSection`, point accelerator, installments, mortgage, and home services are powerful but risk confusing newly onboarded users; Tudo should sequence by verified need.
- **Dark-pattern risk in credit:** deferred-interest or minimum-payment nudges would be especially harmful in a low-income/credit-thin market; design for full-payment defaults.

### 9.5 Metrics to instrument (proposed; Bilt actuals Unknown)

- **Housing activation:** property/lease verified %, first payment completed %, median time to first payment, autopay attach rate, bank-account verification success.
- **Payment quality:** settlement success by rail, return/insufficient-funds rate, retry recovery, dispute rate, fee-preview abandonment.
- **Rewards health:** earn rate, spendable ratio, redemption rate, expiry rate, KES outstanding liability, redemption cost by category, breakage, fraud clawbacks.
- **Neighborhood density:** active merchants within 2 km per active household, member redemption/category penetration, merchant repeat rate, offer-funded share, cost per attributed transaction.
- **Card:** application-to-activation, wallet provisioning rate, top-of-wallet spend, 30-day active, revolve rate (if credit; monitor for harm), fee disclosure comprehension.
- **Privacy/trust:** consent rates, data access requests, incident/MFA challenge rates, replay masking audit pass rate, NPS/trust score.

---

## 10. Observed vs. inferred vs. unknown ledger

| Claim | Status | Evidence / caveat |
|---|---|---|
| Bilt offers Blue (`$0`), Obsidian (`$95`), Palladium (`$495`) cards | **Observed** | Public card page snapshot at research date |
| Cards issued by Column N.A.; serviced by Cardless; Mastercard network | **Observed** | Public card page snapshot |
| No transaction fee on rent/mortgage/HOA for Bilt cards | **Observed** | Public card page / FAQ snapshot; terms may vary |
| Housing payments paid off from linked bank within 24 hours; `$50` fee on insufficient funds; housing credit line behavior | **Observed** (copy) / **Inferred** (server enforcement) | Bundle and public help copy; exact legal terms not fully read |
| Mortgage payments do not post to Bilt Card line of credit; paid off from bank within 24 hours | **Observed** (copy) | Bundle disclaimer string |
| Housing-only multipliers `25% → 0.5X`, `50% → 0.75X`, `75% → 1X`, `100%+ → 1.25X`; Flexible Bilt Cash `4%`; `$30 → 1,000` points | **Observed** | Public card page snapshot; illustrations, not verified legal terms |
| Bilt Cash expires 12 months after earning month; closest-expiry consumed first | **Observed** | Bundle copy strings |
| Reward activity has `PENDING`, `SPENDABLE`, `EXPIRED` states | **Observed** | `/loyalty/user/reward/activity` query string |
| Neighborhood Benefits at 50,000+ merchants; up to +3X at 20,000+ restaurants; examples | **Observed** (marketing claim) | Public neighborhood page; not independently audited |
| Rent can be paid via portal, ACH, Venmo, check, or card; no portal convenience fee claimed | **Observed** (help/FAQ) | Public help/FAQ snapshot; not all landlords/rails guaranteed |
| App uses React Native/Expo with Hermes and EAS OTA rules | **Observed** | `app.config`, `app.manifest`, HBC header, metadata strings |
| Android APK `4.210.0` has 39,344 classes, 93 components, 15 exported | **Observed** | REA APK/manifest Evidence IDs |
| Declared signing cert matches Bilt `assetlinks.json` | **Observed** (declared digest match); cryptographic verification not performed | REA signature summary says `not_performed` |
| Device keys/Play Integrity/root block/screen capture protection | **Observed** (classes/strings); runtime enforcement **Unknown** | `BiltDeviceKeyModule`, `OS_ROOTED`, etc. |
| Sardine, SEON, reCAPTCHA, VGS, Dyneti, Adyen, Plaid, FullStory, etc. are integrated or framed | **Observed** | Classes, CSP origins, SDK strings, routes |
| GraphQL operations are mostly content/config, while transactions are REST-ish | **Inferred** | 145 operation names; exact HTTP schemas unavailable |
| Bilt's revenue mix (interchange, fees, merchant, travel, breakage) | **Inferred** | No financial disclosures in artifacts |
| Exact server tech stack, cloud, database, ledger implementation | **Unknown** | Not observable statically |
| Actual fraud rules, limits, underwriting criteria, retention periods | **Unknown** | Not observable statically; do not assume from strings |
| Bilt Cash funding/accounting and conversion mechanics | **Unknown** | Requires terms/accounting evidence |
| Whether all observed routes are live and authorized | **Unknown** | Client strings can include legacy/disabled/AB-test code |
| Apple Wallet/Google Wallet provisioning end-to-end behavior | **Partially observed** | Android Google Wallet modules/classes observed; iOS details unknown |
| Bilt HCE services' actual role | **Unknown** | Service names observed; do not assume tap-to-pay card emulation |
| Neighborhood Pass wallet pass contents/benefits | **Unknown** | Endpoint observed; pass data not fetched |
| AI Concierge autonomy and data use | **Unknown** | UI/service modules observed; behavior not tested |

## 11. Tudo and Tudo Card adaptation blueprint

### 11.1 Strategic thesis

**Bilt's real innovation is not the plastic; it is the verified household cash-flow graph.** Bilt proved that if you own the rent moment, you can earn the right to be the household's daily payment and rewards layer. Tudo should copy that *control point*, then redesign the monetization and rails for Nairobi and East Africa.

**Recommended positioning:**

> **Tudo is the AI-powered household money and neighborhood rewards app for renters, landlords, and local merchants.** Pay rent and utilities fee-free through Tudo's residential rails, earn KES-pegged TudoPoints on time and nearby spend, and carry the Tudo Card for everyday purchases — with zero hardware for merchants and zero exposure of your neighbors' spending.

**Strategic sequence:**

1. **Own the monthly housing/utility obligation** (rent, water, electricity, internet, waste). Housing is the trust anchor and recurring engagement engine.
2. **Own the local attribution loop** with KE-QR and M-Pesa, where merchants need no new POS hardware.
3. **Make TudoPoints a transparent, merchant-funded, KES 1-pegged loyalty currency** that can pay down rent/utility bills.
4. **Layer Tudo Card as a partner-issued credential** (physical/virtual, tokenized) for card-accepting merchants, online spend, and funded external payments.
5. **Add AI household commerce and privacy-safe neighborhood intelligence** only after the ledger and density are real.

**Why this fits Tudo's constraints and advantages:**

| Tudo asset/constraint | Strategic implication |
|---|---|
| Rent + utility payments in one platform | Stronger recurring footprint than Bilt's rent-only anchor; every household has several monthly bills |
| AI neighborhood commerce platform | Natural path from bill calendar to local purchasing decisions and household budgeting |
| Physical/virtual Tudo Card | A credential layer that can be partner-issued before Tudo takes balance-sheet risk |
| Fee-free residential rent rails vs. external-method charges | Transparent pricing can become a trust differentiator if the cost boundary is crystal clear |
| KES 1-pegged TudoPoints | Removes valuation ambiguity that makes US points confusing; points read as KES utility |
| Open-rail KE-QR + M-Pesa | Meets members and merchants where they already are; avoids forced closed-loop wallet adoption |
| Zero-hardware local merchant rewards | Fast merchant acquisition and low CAC in dense neighborhoods |
| Privacy-safe neighbor spend loop | Can power merchant analytics and social proof without exposing individual purchases |
| 2 km density moat | Winner-take-most local network effects; launch neighborhood by neighborhood, not city-wide |

### 11.2 Product pillars

#### Pillar 1 — Tudo Home: verified household and housing/utility hub

**Job to be done:** "Show me what I owe, help me pay it on time, prove I paid, and reward me for it."

**MVP capabilities:**

- Household/property/unit profile with roles (lease holder, roommate, dependents, property manager).
- Rent setup: landlord/property manager lookup, lease upload/extraction, amount, due date, grace period, payment rail; out-of-network landlord support.
- Utility bill setup: electricity token/utility accounts, water, internet, garbage, service charges; manual bill entry as fallback, then partner integrations.
- Bill calendar and reminders (SMS/WhatsApp/push) with expected amount and cash-flow view.
- Autopay/standing instructions and "pay now"; rent splitting among household members with share invites and status.
- Receipts, immutable payment history, rent-proof document (PDF with verification hash/QR) for employers/agents/credit reporting later.
- Dispute/help flow and landlord confirmation.
- **Tudo Home Pass (later, partner-led):** a direct-debit or pre-funded charge mechanism so housing is paid from linked M-Pesa/bank without creating unlicensed credit. BiltProtect's *user experience* (housing never revolves) without Bilt's balance-sheet mechanics.

**Fee policy (recommended, must be finalized with commercial/legal):**

- **Residential rails:** tenant-facing zero Tudo platform fee for rent/utilities funded from a linked M-Pesa or bank account through Tudo Home, with provider/merchant costs absorbed via landlord subscription/settlement economics or disclosed partner terms. If provider cost cannot be absorbed, Tudo must choose transparently between a small landlord-side fee or a clearly disclosed tenant pass-through — never a hidden markup.
- **External methods:** card payments, cash-agent payments, cross-border cards, or out-of-network manual handling carry a **pre-confirmed, itemized cost-recovery fee** shown before submission. No fee surprise at settlement.
- **No spread on utility tokens/airtime:** post the provider's tariff and any Tudo fee separately.
- **Late/retry/return:** define fees in plain language; do not replicate Bilt's `$50` insufficient-funds fee in a market where KES 50–200 is meaningful. Consider a smaller, capped fee or restriction-based approach with a grace window; validate fairness and legality.

#### Pillar 2 — Tudo Pay: open-rail payment orchestration

**Jobs:** collect residential payments cheaply/reliably; pay landlords/utilities quickly; support external methods with cost recovery; tokenize card credentials.

**Rails:**

- **M-Pesa:** STK Push for member-initiated payment; Paybill/Till or merchant shortcode where appropriate; standing instruction/autopay via approved M-Pesa mechanisms; C2B/B2C callbacks and reconciliation; use a licensed PSP/bank partner where Tudo is not directly licensed. Never confuse Paybill/Till identifiers with Tudo's own account structure without partner approval.
- **Bank:** EFT/RTGS/ACH-like bulk transfers and direct debits via partner bank; virtual accounts/reference codes per household/unit for reconciliation.
- **KE-QR / interoperable QR:** EMVCo-compatible merchant-presented QR where supported by the scheme/PSP; dynamic QR per transaction with signed payload, amount, merchant ID, nonce, expiry. Accept static QR with transaction-reference matching as fallback.
- **Card acquiring/tokenization:** via licensed acquirer/processor partner for card-funded payments; network tokenization for stored credentials; 3-D Secure/SCA for card-not-present.
- **Cash/agent:** partner agent network with one-time payment reference and delayed confirmation; treated as an external method with explicit fee.
- **Escrow/trust:** never hold customer funds outside a licensed/safeguarded partner structure. Payment orchestration should post instructions to regulated partners and record ledger state, not pool balances.

**Orchestration requirements:**

- Payment intent with quote (amount, fees, total, rail, arrival estimate, reward estimate) and signed disclosure snapshot.
- Per-rail adapters with idempotency, timeout, retry, status normalization, and reconciliation files.
- Separate legs: member debit, platform/partner fee, landlord/utility credit, settlement, refund/reversal.
- Ledger-grade journal for every movement; webhook + polling reconciliation with provider statement matching.
- Reconciliation dashboard and break queues (unmatched M-Pesa reference, duplicate callback, short settlement, reversed transfer).

#### Pillar 3 — Tudo Points: KES 1-pegged rewards ledger

**Design principles:**

- **1 TudoPoint = KES 1 of redemption value.** Always display point balances alongside KES value. TudoPoints are a loyalty/rewards currency, **not** a deposit, e-money, stablecoin, or investment.
- **Earn:** transparent rules such as:
  - Base points for on-time rent/utility payments through Tudo rails (percentage of amount, capped; e.g., illustrative `0.5%–1%` base, subject to economics).
  - Bonus for verified on-time streak/household completion, not for taking credit.
  - Merchant-funded bonus when spending at Tudo neighborhood merchants via linked card/KE-QR/M-Pesa; separate from Tudo-funded points.
  - Home Boost analog of Bilt's housing multiplier: local merchant spend in the prior cycle unlocks a higher housing-point bonus next cycle, with simple tiers and a hard cap. Unlike Bilt, base housing points should not require credit-card spend.
- **States:** `PENDING` (until payment settles/return window closes), `SPENDABLE`, `EXPIRED`, `REVERSED`/clawed back. Show expected availability date and expiry.
- **Expiry:** recommend 12 months from earning month (Bilt-aligned), FIFO by closest expiry; proactive reminders at 60/30/7 days; auto-apply near-expiry points to the next rent/utility bill if the member enables it.
- **Redemption:** apply to rent/utility bill (most valuable, most aligned), merchant offers, card statement credit (if card), airtime/data or utility tokens, and later travel/experiences. Avoid cash-out to preserve loyalty-currency characterization and reduce fraud/AML risk.
- **Funding:** every point lot records its funder: Tudo marketing, landlord/property partner, merchant, card interchange partner, or issuer promotion. Partner-funded points settle to cash or are invoiced; do not create unbacked reward liabilities.
- **Accounting:** track outstanding KES liability by lot/funder; recognize breakage only per accounting policy; monthly liability recon and stress test.
- **Fraud/clawback:** reverse points on returned payments, refunded orders, canceled leases, or referral abuse; negative balances blocked at redemption, recovered from future earns or handled per terms.

**Example member story (illustrative):**

> Amina pays KES 35,000 rent via Tudo Home from M-Pesa on time → earns 350 TudoPoints (1% illustrative, pending until landlord confirmation) + 100 bonus for 6-month streak. She spends KES 4,000 at three neighborhood merchants via KE-QR/card → earns 120 merchant-funded points. Her housing bonus tier rises next month. She applies 400 points to her water bill (KES 400 off). Every KES/point conversion is visible in the ledger.

#### Pillar 4 — Tudo Card: partner-issued credential, not shadow credit

**A. MVP: virtual Tudo Card via licensed partner**

- Partner model: bank/PSP/issuer issues card (prepaid, charge, or credit depending on partner/license); scheme rails (Visa/Mastercard); Tudo provides distribution, app experience, rewards, and household integration.
- Card linked to a Tudo wallet/account; top-up/funding via M-Pesa, bank, or partner account. Physical card optional after KYC.
- Tokenized in-app: PAN/CVV captured in partner/VGS-like vault; app receives token/reference only. Apple Pay/Google Pay provisioning if issuer/scheme supports.
- Rewards: TudoPoints on eligible card spend, with merchant-funded bonuses at Tudo neighborhood merchants.
- Controls: freeze/unfreeze, spend limits, channel toggles (online/contactless/ATM), transaction alerts, dispute path, card PIN management via issuer.

**B. Why not BiltProtect at launch**

BiltProtect's "separate credit line with no preset limit, paid within 24 hours" is a credit product requiring underwriting, capital, licensing, and consumer-credit compliance. In Kenya, a digital credit/credit-line product would likely require a CBK-licensed partner and careful disclosure. **Tudo should replicate the member outcome — rent paid on time, never revolving, no interest — using pre-funded/direct-debit mechanics:**

- Member links M-Pesa/bank; Tudo verifies sufficient funds before housing payment; housing is paid directly from member funds or via partner charge paid off immediately.
- If funds are insufficient, Tudo blocks/reschedules with clear notice rather than extending an unlicensed credit line.
- Later, with a licensed bank/lender partner, Tudo can offer a regulated "Home Pass" grace facility with explicit APR, fees, affordability checks, and credit reporting.

**C. Card positioning in East Africa**

- **Utility:** card for online/international/card-accepting merchants where M-Pesa/KE-QR are not accepted, plus a physical credential for members who want one.
- **Not a rent fee workaround:** rent/utilities paid via Tudo residential rails should not need the card and should not incur a card fee; card-funded rent is an external method and must show cost-recovery fees unless the partner subsidizes it.
- **Rewards engine:** card spend feeds TudoPoints and neighborhood offers, but Tudo's core rewards should work without the card via M-Pesa/KE-QR, so the value proposition is inclusive.
- **Card tiers:** avoid annual-fee tiers early; consider invitation/premium household plans bundled with AI concierge or utilities optimization once value is proven.

#### Pillar 5 — Tudo Neighborhood: zero-hardware merchant rewards

**Merchant problem:** small merchants in Nairobi cannot install POS hardware, hate chargebacks, and already accept M-Pesa/QR/cash. They will adopt a rewards network only if it is cheap, simple, and brings measurable customers.

**Recommended merchant experience:**

1. **Onboard via WhatsApp/USSD/Tudo Merchant mini-app:** KYC/business info, M-Pesa/bank settlement, store location, category, offer.
2. **Accept payment/reward:** customer scans Tudo/KE-QR at merchant → amount pre-filled/entered → pays via M-Pesa/card/Tudo wallet → signed transaction token → merchant confirms via phone/USSD → reward posts.
3. **No hardware:** static QR + signed transaction reference + OTP/customer confirmation; dynamic QR generated in customer app for amount-specific checkout; optional M-Pesa transaction-ID verification where permitted.
4. **Merchant console:** sales summary, redemptions, customer cohorts (aggregate), settlement history, offer performance.
5. **Offer types:** merchant-funded bonus points (e.g., `+X TudoPoints`), complimentary item/service, spend-threshold perk, slow-hour discount, new-customer trial. Tudo can co-fund launch promos.
6. **Merchant economics:** pay only on attributed redemption (commission/points funding) or low monthly subscription; no listing fee for basic presence; transparent weekly settlement to M-Pesa/bank.

**Anti-fraud for zero-hardware:**

- Signed QR with nonce, expiry, merchant ID, and amount; verify on server.
- Customer/merchant confirmation handshake; OTP or biometric confirmation above thresholds.
- Device binding, location/geovelocity plausibility, velocity limits, receipt/transaction-reference uniqueness.
- Merchant-level risk score and payout holds for outliers; mystery shopping/field checks; clawback for self-dealing or fake transactions.
- Only assign rewards after settlement/return window (pending state).

#### Pillar 6 — Privacy-safe neighbor spend loop and 2 km density moat

**The 2 km moat:**

- Local commerce is won block by block. Tudo should define a **density score** per zone: active households, verified merchants, monthly active spenders, repeat purchase rate, redemption coverage.
- Launch only when a zone reaches thresholds (illustrative): e.g., at least 300 active households, 40 quality merchants, 15% monthly member redemption rate, and 1.5+ monthly transactions per active member. Do not spread thin across the city.
- Hyperlocal field ops: merchant success managers per 2 km cell; member ambassadors in apartment complexes; landlord/property manager partnerships as a channel.
- Zone-level cold start: seed neighborhood anchors (groceries, pharmacy, salons, gyms, cafés, salons, home services) and co-fund first-visit offers; avoid over-discounting.

**Marketplace/flywheel:**

```
More verified households in 2 km
  → merchants see attributable new/repeat demand
  → better offers + more merchants join
  → more useful Tudo to members
  → higher frequency and data density
  → better AI recommendations and pricing
  → stronger 2 km moat
```

**Privacy-safe spend graph ("Neighborhood Pulse"):**

- **Individual level:** member sees own spend and rewards only; household members share only what they explicitly consent to share (e.g., split shares), never full purchase histories.
- **Merchant level:** merchant sees its own transactions and anonymized cohort benchmarks (e.g., "your repeat rate is 22% vs. zone median 18%"); no identities of competitors' customers.
- **Zone level:** only aggregates that satisfy a k-anonymity threshold (e.g., `k ≥ 20` distinct households or higher for sensitive categories), suppression for small cells, differential privacy noise for published metrics, and sensitive-category exclusion (health, religion, political, reproductive, etc.).
- **Consent:** explicit opt-in for location and personalized recommendations; opt-out does not degrade essential bill payment. Clear notice at collection; retention limits.
- **Architecture:** raw transaction data stays in a restricted analytics environment; only de-identified, aggregated feature sets feed AI recommender/merchant dashboards. No raw neighbor-to-neighbor visibility. Access audited, re-identification tests, DPIA before launch.
- **AI loop:** recommendations use *aggregated* zone demand plus individual's own data (with consent); never reveal another household's spending or infer sensitive traits for targeting. Provide "why am I seeing this?" explanations and ad/offer controls.

#### Pillar 7 — Tudo AI: household commerce and concierge

Bilt's Concierge and "expected AI payment" strings show an assistant layer tied to household and travel. Tudo's AI should be grounded in Tudo's unique data and tasks:

- **Bill assistant:** predict upcoming rent/utilities, warn about cash-flow gaps, suggest autopay/reminder adjustments, explain fees, help split bills.
- **Neighborhood assistant:** "Where can I buy milk nearby with points?" "Find a plumber within 2 km available tomorrow." Rank by relevance, price, distance, quality — with clear disclosure if sponsored.
- **Household commerce:** recurring grocery/water/utility baskets, restock reminders, local price comparison where partner data exists, group purchases for neighbors (aggregated demand) only with explicit member participation.
- **Concierge/booking:** home services, fitness, dining reservations, document reminders; escalate to human support for disputes or financial issues.
- **Guardrails:** never execute payments without explicit confirmation; no hidden dark patterns; no credit/insurance advice; no sensitive-trait targeted ads; human handoff; prompt-injection/style safety checks; tool permissions scoped per action; audit logs; explainable recommendations; cap on data retention for prompts.

### 11.3 Bilt mechanism → Tudo adaptation map

| Bilt observed mechanism | What to copy | What to localize/change for Tudo | Phase |
|---|---|---|---|
| Rent as identity/verification anchor | Make housing the central onboarding and trust object | Combine rent + utilities; include landlord/property-manager confirmation; support off-platform landlords via lease upload and bank/M-Pesa proof | 1 |
| BiltProtect (housing pays off in 24h) | "Housing never revolves" member promise | No unlicensed credit line; use pre-funded/direct-debit partner rails; block insufficient funds; later regulated partner credit | 1 / 3 |
| Fee preview before rent payment | Transparent quote: amount + fees + reward + arrival | Explicit fee boundary: zero tenant platform fee on Tudo residential rails; itemized cost-recovery fee for external methods | 1 |
| Points + Bilt Cash dual currency | State-rich rewards ledger with expiry/pending | Single KES 1-pegged TudoPoints first; add merchant cashback/credits later only if clear; no opaque valuations | 1 |
| Housing multiplier tied to card spend | Reward housing relationship and local activity | Decouple base housing points from card; use on-time streak + merchant-funded local spend for optional boost; cap and disclose | 2 |
| Rent Day monthly ritual | Anchor habit to the 1st of the month | "Tudo First" / "Home Day": bill checklist, utility reminders, local merchant drops, on-time streak bonus — deterministic and transparent | 2 |
| 50,000+ Neighborhood Benefits merchants | Local offer network and map | Zero-hardware merchant QR/M-Pesa first; hyperlocal 2 km zones; merchant-funded offers | 1–2 |
| House Account / POS / mobile checkout | Frictionless repeat purchases and attribution | Merchant QR + signed token + optional M-Pesa reference; no proprietary POS required | 2 |
| Apple Wallet neighborhood pass | Wallet-native identity/membership | Tudo Pass in wallet: member QR, neighborhood benefits, rent payment reminder; optional | 2 |
| Card tiers / upsells / point accelerator | Premium household plans and card monetization | Partner-issued card without annual fee early; premium AI/household subscription later; avoid credit upsell pressure | 2–3 |
| Referrals and invite tracking | Household/neighbor growth with claim states | Reward verified first payment, not signup; anti-ring checks; landlord/merchant referral programs | 1–2 |
| Travel transfers and portal | Aspirational redemption | Later: local travel/experiences and utility/rent redemptions first; avoid costly airline transfer programs until scale | 3 |
| Rent credit reporting | Renter financial inclusion | Opt-in rent/proof-of-payment reporting with CRB/bank partners; data-quality and dispute controls; strong privacy consent | 3 |
| Resident/lease/home services | Expand household wallet share | Lease vault, maintenance requests, home-services marketplace, utility optimization | 2–3 |
| Concierge messaging | AI/human assistant | AI household assistant grounded in bills + 2 km merchant graph; explicit confirmations and no sensitive profiling | 2–3 |
| Layered fraud/KYC SDKs | Risk-based step-up and vaulting | Smaller, licensed local partner stack; M-Pesa SIM-swap and agent fraud controls; one internal risk orchestrator | 1–2 |
| Expo OTA + modular teams | Fast iteration | Same productivity gains, but require staged rollout, code signing, audit, server-side business rules for money movement | 1 |

### 11.4 Segments, personas, and jobs

| Segment | Persona | Core jobs | Tudo value |
|---|---|---|---|
| Urban renter | Amina, 27, marketing analyst sharing a 2-bed in Kilimani | Pay rent on time, split with roommate, track bills, earn rewards on tight budget | Fee-free rent rail, split status, KES-clear points, nearby merchant deals |
| Household manager | Peter, 38, family in Kileleshwa | Manage water/electricity/internet/school service bills, avoid late fees | Bill calendar, reminders, autopay, unified ledger, proof of payment |
| Landlord / property manager | Grace, manages 60 units | Receive rent on time, reconcile who paid, reduce chasing | Tenant-linked references, autopay, reconciliation dashboard, payment receipts (landlord-side monetization) |
| Local merchant | Café, salon, gym, pharmacy, laundry | Bring nearby repeat customers without buying POS hardware | Free QR onboarding, attributed offers, aggregate insights, fast settlement |
| Roommates | Household sub-members | Know their share and payment status without awkward chasing | Split invites, share status, no visibility into each other's other spending |
| Tudo | Platform | Build trust, liquidity, and merchant density without balance-sheet risk | Partner-led payments/card, merchant funding, transparent platform economics |

### 11.5 What Tudo should deliberately **not** copy

1. **Credit-first acquisition.** Do not make a credit card the entry requirement for rent or rewards. In Kenya, credit risk, licensing, and consumer harm are materially different; own payments/rewards first.
2. **BiltProtect's credit-line structure without a license/capital.** Use pre-funding/direct debit and a regulated partner for any future grace product.
3. **Complex points-to-cash games.** Bilt Cash vs. Points is powerful but opaque; TudoPoints should stay KES 1-pegged and simple until members and unit economics justify more asset classes.
4. **Chance-based "rent free" gamification on essential bills.** Legal, fairness, and trust risk; prefer deterministic streaks, savings challenges, and transparent merchant offers.
5. **Heavy SDK sprawl and session replay of financial moments.** Minimize vendors, mask PII, and keep sensitive screens out of replay.
6. **Client-embedded secrets or security decisions.** Use server-side authorization, device attestation, and short-lived tokens; never ship privileged keys.
7. **Hidden spread or markups.** Fee-free residential rails are only a moat if external-method fees and partner costs are honest and predictable.
8. **Raw neighbor data as a product.** The spend loop must be aggregated, opt-in, and privacy-preserving; one privacy scandal would destroy the density moat.

## 12. Tudo technical architecture and data contracts

### 12.1 Architecture principles

1. **Ledger before features.** Every payment, fee, reversal, point earn, and redemption is an append-only journal entry. UI balances are projections, not sources of truth.
2. **Partner-led regulated rails.** Tudo orchestrates; licensed PSPs/banks/issuers hold funds, issue cards, and perform regulated KYC/credit actions. Tudo never commingles customer funds with operating cash or reward liabilities.
3. **Provider adapters, not provider logic in the core.** M-Pesa, bank, KE-QR, card processor, KYC, and messaging are replaceable adapters behind normalized interfaces.
4. **Open rails first, own credential second.** M-Pesa and KE-QR must work without the Tudo Card; the card extends reach, not gatekeeps rewards.
5. **Privacy is an architectural constraint.** Raw neighbor spend is never exposed; only zone aggregates satisfying k-anonymity/differential-privacy thresholds leave the restricted analytics domain.
6. **Server-authoritative money and rewards.** Clients render quotes and collect intent; only server-side rule engines, signed QR validation, and ledgers decide balances and eligibility.
7. **Idempotent, observable, reconcilable.** Every write has an idempotency key, correlation ID, outbox event, audit trail, and reconciliation job against provider statements.
8. **Modular domains, pragmatic deployment.** Start as a modular monolith with clear bounded contexts and an event outbox; split high-load/regulated services (payments, ledger, QR, AI) as volume demands. Avoid premature microservice sprawl.

### 12.2 Reference architecture

```mermaid
flowchart TB
  subgraph Clients["Tudo clients"]
    App["Tudo member app\nReact Native/Expo (recommended)"]
    Landlord["Landlord / property-manager web/PWA"]
    Merchant["Merchant PWA / WhatsApp / USSD"]
    Wallet["Wallet passes / push provisioning"]
  end

  subgraph Edge["Edge"]
    WAF["CDN + WAF + API gateway"]
    Auth["Auth service\npasskeys + OTP + device binding"]
    Flags["Feature flags + remote config"]
  end

  subgraph Core["Tudo core domains"]
    Identity["Identity & Household\nmembers, roles, consents"]
    Property["Property & Lease\nlandlord, unit, lease, documents"]
    Billing["Billing & Obligations\nrent, utilities, schedules"]
    Pay["Payment Orchestration\nquotes, intents, rails, retries"]
    Ledger["Double-entry Ledger\ncustomer funds flows + settlement"]
    Rewards["Rewards Engine & Ledger\nrules, lots, expiry, redemptions"]
    MerchantSvc["Merchant & Offers\ncatalog, offers, QR attribution"]
    CardSvc["Card Integration\napplications, tokens, controls"]
    Risk["Risk & Fraud\nsignals, limits, step-up"]
    Notify["Notifications\nSMS, WhatsApp, push, email"]
    AI["AI Orchestrator\nbill assistant, neighborhood search"]
    Reconcile["Reconciliation & Ops\nbreak queues, disputes"]
  end

  subgraph Providers["Licensed partners & adapters"]
    Mpesa["M-Pesa / PSP\nSTK, C2B, B2C, standing orders"]
    Bank["Bank rails\nEFT/RTGS/direct debit/virtual accounts"]
    QR["KE-QR / EMVCo QR"]
    CardProc["Card issuer / processor\n+ VGS-like vault + 3DS"]
    KYC["KYC/AML & identity\nlocal licensed providers"]
    Msg["SMS / WhatsApp / push providers"]
    Credit["Future: CRB / licensed lender"]
  end

  subgraph Data["Data & analytics"]
    PG["PostgreSQL\nOLTP + ledgers"]
    Bus["Event bus / outbox\n(domain events)"]
    Obj["Encrypted object store\nleases, receipts"]
    DW["Restricted analytics zone\npseudonymized events"]
    Pulse["Neighborhood Pulse\nk-anonymity / DP aggregates"]
    AIStore["Vector/RAG store\napproved content only"]
  end

  App --> WAF
  Landlord --> WAF
  Merchant --> WAF
  App --> Wallet
  WAF --> Auth
  WAF --> Identity
  WAF --> Property
  WAF --> Billing
  WAF --> Pay
  WAF --> Rewards
  WAF --> MerchantSvc
  WAF --> CardSvc
  WAF --> AI
  Pay --> Ledger
  Rewards --> Ledger
  Pay --> Mpesa
  Pay --> Bank
  Pay --> QR
  Pay --> CardProc
  MerchantSvc --> QR
  CardSvc --> CardProc
  Identity --> KYC
  Risk --> KYC
  Pay --> Risk
  Rewards --> Risk
  MerchantSvc --> Risk
  Notify --> Msg
  Pay --> Bus
  Rewards --> Bus
  MerchantSvc --> Bus
  Identity --> PG
  Pay --> PG
  Ledger --> PG
  Rewards --> PG
  MerchantSvc --> PG
  Bus --> DW
  DW --> Pulse
  Pulse --> AI
  AI --> AIStore
  Property --> Obj
  Billing --> Obj
  Pay --> Reconcile
  Pay --> Notify
  Future["Future: credit / rent reporting"] -.-> Credit
```

### 12.3 Service responsibilities and boundaries

| Service/module | Owns | Does not own | Key events |
|---|---|---|---|
| Identity & Household | Account, session, device binding, household roles, consents, authz policy | Bank/card credentials, payment state | `member.created`, `device.bound`, `consent.granted/revoked` |
| Property & Lease | Properties, units, landlords/managers, leases, documents, verification status | Payment instruments, money movement | `lease.verified`, `lease.updated`, `landlord.invited` |
| Billing & Obligations | Rent/utility obligations, due dates, schedules, expected amounts, split shares | Actual settlement or ledger balance | `obligation.created`, `obligation.due`, `split.share_paid` |
| Payment Orchestration | Quote, fee snapshot, payment intent, rail routing, retries, provider callbacks | Ownership of funds (partner holds), reward balances | `payment.initiated`, `payment.settled`, `payment.failed/returned` |
| Ledger | Chart of accounts, journals, postings, balances, reconciliation status | Business rules or pricing | `journal.posted`, `settlement.matched` |
| Rewards Engine | Earn rules/versioning, lots, expiry, redemption catalog, partner funding, fraud holds | Core payment state or cash custody | `reward.earned_pending`, `reward.available`, `reward.redeemed`, `reward.expired`, `reward.reversed` |
| Merchant & Offers | Merchant KYB/profile, locations, offers, QR sessions, attribution, merchant payouts | Card network authorization | `merchant.approved`, `qr.generated`, `attribution.confirmed`, `offer.funded` |
| Card Integration | Partner card application, card refs/tokens, controls, wallet provisioning, disputes | Issuing credit decisions/balance sheet (partner) | `card.issued`, `card.tokenized`, `card.frozen`, `card.transaction` |
| Risk & Fraud | Device/behavior signals, rules, step-ups, limits, case management | Business pricing | `risk.scored`, `risk.stepped_up`, `risk.blocked` |
| AI Orchestrator | Tool-calling agent, retrieval over approved content, explanations, guardrails | Direct fund movement without confirmation | `ai.recommendation`, `ai.action_proposed`, `ai.action_confirmed` |
| Privacy/Analytics | Pseudonymization, aggregation thresholds, DP, access control, DPIA evidence | Raw PII access by business users | `aggregate.published`, `access.audited` |

### 12.4 Tudo domain model and data contracts

**Conventions:**

- **IDs:** UUIDv7/ULID strings; never expose sequential database IDs.
- **Money:** integer minor units (`amountMinor`, KES has 2 decimal units; store as integer cents) plus `currency: "KES"`; never floats. Display formatting is client-side.
- **Points:** integer points; 1 TudoPoint = KES 1 redemption value; store redemptions in KES minor units and points ledger units consistently.
- **Time:** UTC ISO-8601 timestamps; due dates as local `Africa/Nairobi` calendar dates.
- **PII:** encrypt at rest, tokenize/mask in APIs (`msisdnMasked`, `nationalIdLast4`), store hashes for matching where possible; restrict raw values to KYC/payment services.
- **Audit:** immutable `audit_log` and event outbox for all state changes; actor, source, request ID, before/after or event payload hash.

**Core entities (minimum viable schema):**

| Table/entity | Key fields (illustrative) | Notes |
|---|---|---|
| `member` | `id`, `status`, `display_name`, `email_hash`, `phone_hash`, `kyc_tier`, `created_at` | Role/permission separate from profile |
| `household` | `id`, `name`, `zone_id`, `status` | Economic unit for bills, rewards, splits |
| `household_member` | `household_id`, `member_id`, `role` (`OWNER`, `ADULT`, `ROOMMATE`, `DEPENDENT`), `permissions`, `joined_at` | Authz checks on every object |
| `property` / `unit` | `id`, `landlord_id`, `manager_id`, `address`, `geohash`, `unit_label`, `status` | Geohash/coarse coordinates for zone aggregation; exact coordinates restricted |
| `lease` | `id`, `unit_id`, `household_id`, `start_date`, `end_date`, `rent_amount_minor`, `due_day`, `verification_status`, `document_id` | Evidence for rent proof; extract with human review |
| `landlord` / `property_manager` | `id`, `type`, `settlement_method_id`, `kyc_status`, `payout_preference` | Payout details tokenized with PSP/bank |
| `obligation` | `id`, `household_id`, `type` (`RENT`, `WATER`, `ELECTRICITY`, `INTERNET`, `SERVICE_CHARGE`, ...), `amount_due_minor`, `period_start/end`, `due_date`, `status`, `provider_ref` | Utility amounts may be variable/actual vs estimated |
| `payment_instrument` | `id`, `member_id`, `type` (`MPESA`, `BANK`, `CARD`, `WALLET`, `CASH_AGENT`), `provider_token`, `masked_identifier`, `status`, `is_default` | Never store raw card PAN/CVV; M-Pesa MSISDN encrypted/masked |
| `payment_intent` | `id`, `obligation_id`, `household_id`, `amount_minor`, `fee_quote_json`, `rail`, `status`, `idempotency_key`, `provider_refs` | One intent can have multiple legs |
| `payment_leg` | `id`, `payment_intent_id`, `leg_type` (`MEMBER_DEBIT`, `PARTNER_FEE`, `PAYEE_CREDIT`, `REVERSAL`), `amount_minor`, `status`, `provider_ref` | Supports split legs and reconciliation |
| `ledger_account` | `id`, `type` (`ASSET`, `LIABILITY`, `REVENUE`, `EXPENSE`), `owner_type`, `owner_id`, `currency` | Chart of accounts; reward liability separate from customer funds |
| `journal` / `posting` | `journal_id`, `idempotency_key`, `source_type`, `source_id`, `posted_at`; `account_id`, `direction`, `amount_minor` | Debits = credits per journal; immutable |
| `reward_account` | `id`, `household_id`/`member_id`, `asset_class` (`TUDO_POINTS`), `status` | Balance is projection of journal |
| `reward_lot` | `id`, `reward_account_id`, `source_type`, `source_id`, `points_original`, `points_remaining`, `state`, `earned_at`, `expires_at`, `funder_type`, `funder_id`, `rule_version` | FIFO by `(expires_at, earned_at, id)` |
| `reward_journal` | `id`, `lot_id`, `entry_type` (`EARN_PENDING`, `MATURE`, `REDEEM`, `EXPIRE`, `REVERSE`), `points_delta`, `idempotency_key`, `created_at` | Append-only |
| `redemption` | `id`, `reward_account_id`, `catalog_item`, `points_requested`, `kes_value_minor`, `status`, `fulfillment_ref` | Allocation rows link to lots |
| `merchant` / `location` | `id`, `legal_name`, `display_name`, `kyc_status`, `category`, `geohash`, `settlement_method_id`, `status` | Category taxonomy; sensitive categories restricted |
| `offer` | `id`, `merchant_id`, `type`, `funding_type` (`MERCHANT`, `TUDO`, `PARTNER`), `reward_rate/points`, `cap`, `start/end`, `eligibility`, `status` | Store disclosure snapshot |
| `qr_session` | `id`, `merchant_id`, `location_id`, `offer_id`, `nonce`, `signed_payload`, `expires_at`, `amount_minor?`, `status` | Short expiry; replay protection |
| `attribution` | `id`, `qr_session_id`, `payment_intent_id`, `merchant_id`, `household_id`, `amount_minor`, `reward_rule_version`, `status` | Pending until payment settles/return window |
| `card_ref` | `id`, `member_id`, `partner_card_id`, `last4`, `brand`, `status`, `token_ref`, `controls_json` | Partner is system of record for card balance/PAN |
| `consent` | `id`, `member_id`, `purpose`, `status`, `version`, `granted_at`, `revoked_at`, `evidence_hash` | Purpose-specific: analytics, location, marketing, CRB later |
| `risk_event` | `id`, `subject_type/id`, `event_type`, `score`, `decision`, `reasons`, `vendor_refs` | Restricted access; retention per policy |
| `outbox_event` | `id`, `aggregate_type/id`, `event_type`, `payload`, `status`, `published_at` | Transactional outbox for reliable events |

**Relationship summary:**

```
Household 1─* HouseholdMember
Household 1─* Obligation 1─* PaymentIntent 1─* PaymentLeg
PaymentIntent 1─* Journal 1─* Posting
Household 1─* RewardAccount 1─* RewardLot 1─* RewardJournal
Merchant 1─* Location 1─* QRSession 1─0..1 Attribution
Member 1─* CardRef (partner-owned card)
Member 1─* Consent
```

### 12.5 Recommended Tudo API surface (not Bilt endpoints)

All endpoints are under `https://api.tudo.example/v1` (illustrative host). Require `Authorization: Bearer <short-lived access token>`, `X-Device-Id` / attestation header where supported, and `Idempotency-Key` on all POST/PATCH money mutations.

**Auth and consent**

| Method + path | Purpose | Notes |
|---|---|---|
| `POST /auth/otp/request` | Start phone OTP | Rate-limited, reCAPTCHA/risk check, no user enumeration |
| `POST /auth/otp/verify` | Verify OTP and create session | Returns short-lived access + rotating refresh; bind device |
| `POST /auth/passkeys/register` / `POST /auth/passkeys/login` | Passkey auth | Recommended primary auth for repeat users |
| `GET /me` | Profile, households, permissions | Minimal PII in response |
| `GET/POST /me/consents` | View/grant/revoke purpose consents | Versioned evidence |

**Household, property, and obligations**

| Method + path | Purpose |
|---|---|
| `POST /households` / `GET /households/{id}` | Create/read household |
| `POST /households/{id}/members/invite` | Invite roommate/adult with role/permissions |
| `POST /properties/lookup` | Search property/landlord or parse listing link |
| `POST /leases` / `POST /leases/{id}/documents` | Submit lease + encrypted document upload |
| `POST /obligations` / `GET /obligations?householdId=&status=&dueBefore=` | Add rent/utility obligation; list calendar |
| `POST /obligations/{id}/split` | Create split shares among household members |
| `GET /obligations/{id}/proof` | Download verified payment proof/receipt |

**Quotes, payments, instruments, autopay**

| Method + path | Purpose |
|---|---|
| `POST /payments/quotes` | Compute amount, fees, rail options, arrival estimate, reward preview; returns signed `quoteId` with expiry |
| `POST /payments` | Execute against a quote with `Idempotency-Key`; returns intent and next action (e.g., M-Pesa STK push) |
| `GET /payments/{id}` / `GET /payments?householdId=&from=&to=` | Status, legs, receipts, history |
| `POST /payments/{id}/retry` / `POST /payments/{id}/cancel` | Controlled retry/cancel per state machine |
| `POST /payment-methods` / `DELETE /payment-methods/{id}` | Add/remove tokenized M-Pesa/bank/card |
| `POST /autopay` / `PATCH /autopay/{id}` / `GET /autopay` | Manage autopay rules and limits |
| `POST /webhooks/{provider}` | Provider callbacks with signature verification, replay protection, idempotent processing |

**Rewards**

| Method + path | Purpose |
|---|---|
| `GET /rewards/balance` | Spendable, pending, expiring-soon points with KES value |
| `GET /rewards/ledger?state=&cursor=` | Lot/activity ledger for transparency |
| `GET /rewards/rules?version=` | Current earn/expiry rules and funder disclosures |
| `GET /rewards/catalog` | Redemption options (rent/utility credit, merchant offers, etc.) |
| `POST /rewards/redemptions` | Redeem points (idempotent); returns allocation and fulfillment state |
| `POST /rewards/redemptions/{id}/cancel` | Cancel if fulfillment not started |

**Merchants, neighborhood, QR, and Card**

| Method + path | Purpose |
|---|---|
| `GET /merchants/nearby?geohash=&lat=&lng=&radiusM=&category=` | Nearby merchants/offers within 2 km; return distance, not raw coordinates of others |
| `GET /offers?merchantId=&category=&geohash=` | Eligible offers with funding disclosure |
| `POST /qr/sessions` | Create signed, short-lived QR/payment session for a merchant/location/offer |
| `POST /qr/sessions/{id}/confirm` | Customer/merchant confirmation step for zero-hardware attribution |
| `POST /attributions/{id}/receipt` | Optional receipt/transaction reference evidence for matching |
| `POST /cards/applications` / `GET /cards` / `PATCH /cards/{id}/controls` | Partner card application/status; card refs and controls |
| `POST /cards/{id}/tokenization-sessions` | Create partner-hosted tokenization/wallet provisioning session |
| `POST /merchants/onboarding` / `GET /merchants/{id}/settlements` | Merchant KYB onboarding and settlement reporting |

**Example: payment quote request/response (synthetic)**

```json
POST /v1/payments/quotes
Idempotency-Key: 01JQ9Z3K6M2T9V8B7C4D5E6F7G
{
  "obligationId": "obl_01JQ9Y...",
  "amountMinor": 3500000,
  "rail": "MPESA_RESIDENTIAL",
  "paymentMethodId": "pm_01JQ9X..."
}
```

```json
{
  "quoteId": "qt_01JQ9Z...",
  "expiresAt": "2026-12-18T10:15:00Z",
  "currency": "KES",
  "obligationAmountMinor": 3500000,
  "fees": [
    {"type": "TUDO_PLATFORM_FEE", "amountMinor": 0, "disclosure": "Fee-free residential rail"},
    {"type": "EXTERNAL_RAIL_FEE", "amountMinor": 0, "disclosure": "Not applicable"}
  ],
  "totalMemberDebitMinor": 3500000,
  "payeeCreditMinor": 3500000,
  "arrivalEstimate": {"rail": "MPESA_RESIDENTIAL", "expectedMinutes": 5},
  "rewardPreview": {"points": 350, "state": "PENDING_UNTIL_SETTLED", "kesValueMinor": 35000},
  "disclosures": {"version": "pricing-2026-12-01", "termsUrl": "https://tudo.example/terms/pricing"}
}
```

**Example: create payment response (synthetic)**

```json
POST /v1/payments
Idempotency-Key: 01JQ9Z3K6M2T9V8B7C4D5E6F7G
{
  "quoteId": "qt_01JQ9Z...",
  "paymentMethodId": "pm_01JQ9X...",
  "confirmTotalMinor": 3500000
}
```

```json
{
  "paymentId": "pay_01JQ9Z...",
  "status": "PROCESSING",
  "nextAction": {
    "type": "MPESA_STK_PUSH",
    "message": "Enter your M-Pesa PIN to complete KES 35,000.00",
    "expiresAt": "2026-12-18T10:05:00Z"
  },
  "rewardPreview": {"points": 350, "state": "PENDING_UNTIL_SETTLED"}
}
```

**Standard error envelope (recommended):**

```json
{
  "error": {
    "code": "QUOTE_EXPIRED",
    "message": "This payment quote expired. Request a new quote to continue.",
    "requestId": "req_01JQ9...",
    "retryable": true,
    "details": [{"field": "quoteId", "issue": "EXPIRED"}]
  }
}
```

**Idempotency and state rules:**

- `Idempotency-Key` unique per member + endpoint; repeated request returns the original result, not a second charge.
- Quotes expire (e.g., 10–15 minutes) and snapshot fees/rule versions; paying after expiry requires a new quote.
- Provider callbacks can arrive out of order or duplicate; process via inbox table keyed by `provider + event_id`, then reconcile state by latest authoritative status.
- API never accepts client-computed fees, points, or exchange rates; all amounts and rules are server-derived.

### 12.6 Ledger posting examples (reference; validate with auditors)

**Rent paid by member via M-Pesa, landlord payable after settlement (principal only; platform fee zero):**

| Journal | Account | Debit (KES) | Credit (KES) |
|---|---|---|---|
| Collection | PSP/M-Pesa clearing (asset) | 35,000.00 | |
| Collection | Landlord payable (liability) | | 35,000.00 |
| Settlement | Landlord payable (liability) | 35,000.00 | |
| Settlement | Bank/PSP settlement to landlord (asset) | | 35,000.00 |
| Reward earn (on settlement) | Rewards expense / funded cost (expense) | 350.00 | |
| Reward earn | TudoPoints liability (liability) | | 350.00 |

**Merchant-funded neighborhood bonus (e.g., 100 points for KES 4,000 purchase):**

| Journal | Account | Debit (KES) | Credit (KES) |
|---|---|---|---|
| Attribution confirmed | Partner/merchant receivable (asset) | 100.00 | |
| Attribution confirmed | TudoPoints liability (liability) | | 100.00 |
| Merchant settlement | Merchant payable / receivable settlement | per merchant contract | |

**Member redeems 400 points against water bill:**

| Journal | Account | Debit (KES) | Credit (KES) |
|---|---|---|---|
| Redemption | TudoPoints liability (liability) | 400.00 | |
| Redemption | Utility bill payable / member benefit clearing (liability) | | 400.00 |

**Expiry (per accounting policy; only if breakage is recognized):**

| Journal | Account | Debit (KES) | Credit (KES) |
|---|---|---|---|
| Expiry job | TudoPoints liability (liability) | X | |
| Expiry job | Breakage revenue (revenue) | | X |

**Controls/invariants:**

- Every journal balances (`sum(debits) == sum(credits)`), is append-only, and has a unique idempotency key.
- `reward_lot.points_remaining` must equal `points_original + sum(reward_journal.points_delta)`.
- `reward_account` available balance = sum of `SPENDABLE` lot remainders; pending balance = sum of `PENDING` lots; `EXPIRED` lots have zero remaining after booking.
- Customer funds/PSP clearing accounts are reconciled daily against provider statements; reward liability is never used to fund operations or customer refunds.
- Negative reward balances are prevented at the account level or explicitly converted to a receivable workflow after fraud/clawback review.

### 12.7 Zero-hardware KE-QR and M-Pesa attribution sequence

```mermaid
sequenceDiagram
  participant M as Member app
  participant API as Tudo API
  participant MQ as Merchant/QR service
  participant PSP as M-Pesa/PSP or Card processor
  participant LED as Ledger
  participant REW as Rewards
  participant MER as Merchant console

  M->>API: Resolve scanned QR / open nearby merchant
  API->>MQ: Validate signed dynamic QR or static merchant ref
  MQ-->>API: Merchant, location, active offer, amount rules
  API-->>M: Show total, fee disclosure, reward preview
  M->>API: Confirm payment (idempotency key)
  API->>PSP: Initiate M-Pesa STK / card charge / bank debit
  PSP-->>API: Webhook: settled (or pending/failed)
  API->>LED: Post collection + payable journals
  API->>MQ: Create attribution (pending until return window)
  MQ->>PSP: Verify transaction reference against statement/callback
  MQ->>REW: attribution.confirmed → earn pending points
  REW->>LED: Post reward expense + liability (merchant-funded portion)
  API-->>M: Receipt + points pending
  API->>MER: Notify sale/analytics (no other household data)
```

**QR security details:**

- Dynamic QR payload (example schema, not a standard): `{v:1, mid, lid, sid, nonce, exp, amt?, offerId?, sig}` signed by Tudo's server key (Ed25519/ECDSA) and verified offline by the member app where safe, then re-verified online.
- Static merchant QR encodes only an opaque merchant/location ID; the app resolves offers server-side. Never trust client-supplied amount or reward rate.
- For M-Pesa payments, rely on Daraja/PSP C2B callbacks and statement reconciliation; do not scrape customer SMS messages. If Members paste an M-Pesa confirmation code as a fallback, treat it as untrusted evidence and verify against PSP records before awarding points.
- For card payments at merchants, use acquirer/processor transaction data and optional location/time matching; keep reward pending until settlement/return window.
- For cash payments (if allowed), require merchant confirmation + customer OTP + periodic field audit; consider excluding cash from points initially due to fraud risk.

### 12.8 Data classification, privacy, and access architecture

| Class | Examples | Controls |
|---|---|---|
| Restricted | Raw PAN/CVV (never stored by Tudo), national ID, KYC docs, exact home coordinates, full MSISDN, bank account numbers, card tokens | Partner vault or Tudo KMS-encrypted fields with field-level access; MFA; no analytics export; strict retention; access audit |
| Confidential | Lease documents, payment amounts/history, utility account IDs, complaint/dispute notes, risk scores | Encrypted at rest; role-based access; masking in logs; need-to-know support tooling |
| Internal | Aggregate zone metrics above threshold, merchant operational metrics | Access-controlled warehouse; no re-identification; retention |
| Public | Merchant names/categories/offer text, published Tudo rules | CDN; versioned |

**Neighborhood Pulse pipeline:**

1. Ingest raw events into restricted operational/analytics zone with pseudonymous `household_key`; no PII fields.
2. Aggregate into **zone cell + category + time bucket**; enforce minimum cohort size (recommended `k ≥ 20`, higher for sensitive categories; suppress complementary cells).
3. Apply differential privacy noise or other approved statistical disclosure control before publishing to merchant dashboards or AI feature store.
4. Sensitive categories (health, pharmacy, reproductive, religious, political, etc.) excluded from cross-merchant profiling and from any neighbor-facing trend; pharmacy rewards handled within merchant relationship with strict limits.
5. Re-identification risk review and DPIA before every new analytics/AI use case; member consent for location, recommendations, and marketing; opt-out honored.

**AI tooling controls:**

- Retrieval only from approved merchant/offer/help content; no model training on raw payment data without explicit governance approval.
- Tool calls are scoped (`search_merchants`, `get_bill_summary`, `propose_payment`, `create_reminder`); payment tool returns a proposal that requires explicit user confirmation and server-side quote.
- Log prompts/outputs with PII redaction; retention short; evaluate prompt injection from merchant/user content; human escalation for disputes and financial hardship.

### 12.9 Tudo Card integration blueprint

| Capability | Recommended partner model | Tudo responsibility | Key controls |
|---|---|---|---|
| Program & BIN | Licensed bank/issuer or card program manager; scheme certification | Brand, distribution, UX, rewards | Contractual roles, scheme rules, card program agreement |
| KYC/credit decision | Partner-led for regulated card (prepaid/credit) | Collect consents, pass needed data, show disclosures | No hidden credit checks; adverse-action/decline clarity; UDAAP-like fairness |
| PAN/CVV capture & tokenization | Partner/vault-hosted SDK; network tokenization | Never see/store raw PAN; reference tokens only | PCI DSS scope minimization, SAQ, pen tests, CSP, no PAN in logs/FullStory |
| Wallet provisioning | Issuer/scheme token requestor APIs | Native wallet buttons, status UX | Device binding, step-up auth, token lifecycle events, lost-device revoke |
| Funding/repayment | M-Pesa/bank via partner; partner ledger is card system of record | Orchestrate top-up/repayment, notify, show statements | Prevent double funding; clear cut-off/arrival times; safeguarding via partner |
| Controls & alerts | Partner control APIs + Tudo UX | Freeze, limits, channel toggles, alerts | Server-side authz; immediate propagation; fallback via partner support |
| Transactions & rewards | Partner webhook/statement files | Attribute eligible spend, show pending TudoPoints, merchant bonuses | MCC/channel eligibility rules; settled-only maturity; return/chargeback clawback |
| Disputes/chargebacks | Partner process | Frontline intake, evidence collection, status tracking | SLAs, audit trail, no false promises; clear provisional-credit rules |
| Statements/fees | Partner system of record | Display/export, fee explanations | Monthly reconciliation, clear interest/fee disclosure if credit |

**Card launch gate:** do not launch Tudo Card branding until partner, scheme, BIN, KYC, dispute, and data-processing agreements are signed and a penetration test/PCI scope review is complete. Until then, ship "Tudo Pay" with M-Pesa/bank/KE-QR and TudoPoints.

## 13. Tudo phased roadmap, economics, and KPIs

### 13.1 Phased roadmap

Targets below are **planning recommendations**, not validated financial commitments. Each phase has a go/no-go gate.

| Phase | Timing | Scope | Deliverables | Exit gate (recommended) |
|---|---|---|---|---|
| **0 — Foundations & partnerships** | Weeks 0–8 | Legal/regulatory map, PSP/bank partner selection, card-program RFI, pilot-zone selection, fee policy, ledger architecture, DPIA, security baseline | Signed LOIs/term sheets; entity/data-flow map; pricing & disclosure copy; core ledger and API skeleton; zone merchant/household research | Licensed rail partner contracted; fee model stress-tested; DPIA approved; pilot zone chosen with 3+ landlord partners and 30+ merchant letters of intent |
| **1 — Tudo Home MVP** | Months 2–4 | Rent + manual/utility obligations, household roles, lease/property setup, M-Pesa/bank residential rails via partner, fee quote, receipts/proof of payment, split rent (basic), TudoPoints earn/pending/spendable/expire, redemption to bill, notifications | Production mobile app + landlord web; double-entry ledger + reward ledger; reconciliation console; customer support/dispute flow; basic risk engine | 250+ activated households and 100+ first settled rent payments in one zone; ≥98% auto-reconciled payments; zero unresolved ledger breaks >T+1; fee complaints <1%; redemption-to-bill live |
| **2 — Neighborhood & Tudo Card v1** | Months 4–8 | Zero-hardware QR/M-Pesa merchant attribution, merchant onboarding console, merchant-funded offers, neighborhood map/search inside 2 km, Neighborhood Pulse aggregates (k-anonymized), AI bill assistant, partner-issued virtual Tudo Card + wallet provisioning, mobile checkout/OTP | Merchant PWA/WhatsApp flow; signed QR service; offer engine; privacy analytics pipeline; card partner integration; AI assistant with tool confirmations; TudoPoints from card + merchants | 40+ active merchants and 15% monthly redemption penetration in zone; fraud loss within budget; card tokenization live with zero PAN storage; privacy review passed; positive contribution before fixed opex at pilot volume or clear path |
| **3 — Density & household expansion** | Months 8–14 | Physical Tudo Card, autopay/standing instructions for utilities, advanced split/autopay, landlord/property-manager dashboard, Tudo Pass wallet pass, premium household plan, partner utility integrations, additional Nairobi zones | Multi-zone playbook; merchant success ops; premium plan; landlord SaaS; card controls/disputes; expanded AI (reminders, household baskets) | 3+ zones meeting density thresholds; card activation and 30-day active targets; merchant repeat rate improving; reward liability and reconciliation within policy; CAC payback trending <12 months |
| **4 — Regulated credit & financial inclusion (only with partners)** | Months 14–24 | Opt-in rent/utility proof reporting to CRB/bank partners; regulated “Home Pass” grace facility via licensed lender/bank; savings goals; insurance/utility add-ons; travel/experiences | Partner contracts, affordability/fair-lending testing, disclosures, credit reporting controls, expanded catalog | Partner sign-off, consumer-protection review, loss/affordability guardrails, transparent APR/fees; no unlicensed lending; complaints and hardship metrics reviewed |
| **5 — Regional expansion** | Months 18–24+ | Second East African city/country as regulatory and partner map allows; localized rails/QR/M-Pesa equivalents | Country playbooks, local entities/partners, localization, fraud models | Unit economics proven in Nairobi; compliance per market; local leadership and merchant supply |

**Sequencing rationale:**

- **Phase 1 must prove money movement and trust before rewarding local spend.** A rewards program on top of unreliable rent payments destroys trust faster than no rewards.
- **Phase 2 pairs merchant density with the virtual card.** The card expands utility, but zero-hardware QR/M-Pesa rewards make the network inclusive.
- **Credit comes last and through partners.** Bilt's housing credit mechanics are attractive but are the most regulated and capital-intensive part.

### 13.2 Illustrative unit economics (model, not a forecast)

The point of this model is to expose the **reward and rail-cost tension**, not to predict Tudo's economics. All assumptions must be replaced by signed partner tariffs and pilot data.

**Assumptions for 1,000 active households in a steady-state month:**

| Assumption | Illustrative value |
|---|---|
| Active households | 1,000 |
| Average monthly rent paid via Tudo | KES 30,000 |
| Average monthly utilities paid via Tudo | KES 6,000 |
| Total housing/utility TPV | KES 36,000,000 |
| Households shopping in-network monthly | 25% (250) |
| Average in-network GMV per shopping household | KES 5,000 |
| Merchant network take rate on attributed GMV | 2.5% |
| Card-active households | 300 |
| Average card spend per active cardholder | KES 12,000/month |
| Tudo net revenue share on card spend (partner-dependent) | 1.2% |
| Landlord/property-manager SaaS + reconciliation fee | KES 120/unit/month |
| Premium plan attach | 4% at KES 500/month |
| Tudo-funded housing points | 0.25% of housing/utility TPV (i.e., 250 points per KES 100,000; illustrative, capped) |
| Merchant-funded points | Fully funded by merchant offer; pass-through, not modeled as Tudo cost |
| Communications + risk/KYC + support variable cost | KES 25 per active household/month |

**Illustrative monthly contribution before rail fees, card rewards, and fixed opex:**

| Line | Calculation | KES/month |
|---|---|---:|
| Landlord SaaS | 1,000 × 120 | 120,000 |
| Merchant network take | 250 × 5,000 × 2.5% | 31,250 |
| Card net revenue share | 300 × 12,000 × 1.2% | 43,200 |
| Premium plan | 1,000 × 4% × 500 | 20,000 |
| **Modeled revenue** | | **214,450** |
| Tudo-funded housing points | 36,000,000 × 0.25% | (90,000) |
| Comms/risk/KYC/support | 1,000 × 25 | (25,000) |
| **Contribution before rail fees/card rewards/fixed opex** | | **99,450** |
| *Stress line:* illustrative rail/PSP cost at 0.5% of TPV | 36,000,000 × 0.5% | *(180,000)* |
| *Stress result:* contribution after rail cost | | **(80,550)** |

**Key conclusion:** fee-free residential rails plus a 0.25% housing-point giveaway are only viable if rail costs are materially below 0.28% of TPV, are subsidized by a landlord/partner, or are recovered through landlord SaaS/merchant/card economics at higher scale or ARPU. **Tudo must negotiate rail pricing before promising fee-free rent plus points.** Possible levers:

- Partner bank/PSP volume pricing and bulk settlement (batch bank transfers, lower-cost rails where customer urgency allows).
- Landlord-side subscription or settlement fee rather than tenant-paid platform fee.
- Lower base housing points (e.g., capped KES 50–100 per payment) or partner-funded points, with richer merchant-funded rewards.
- Higher merchant network take/attached offers and card revenue share once density and card activation increase.
- Float/settlement efficiency and reconciliation automation reducing ops cost.
- Premium household plan for AI, utilities optimization, and waived external fees.

**Unit-economics formulas to track:**

```
Housing contribution = landlord_saas + merchant_take + card_net_share + premium
                       - tudopoints_funded_cost - rail_cost - comms_risk_support

Reward liability coverage = (cash + partner receivables + committed funding)
                            / outstanding TudoPoints KES liability

CAC payback (months) = blended CAC / monthly contribution per active household

LTV = monthly contribution × expected active months × gross margin
```

**Guardrails:**

- Never let outstanding TudoPoints liability exceed committed funding plus a board-approved reserve; model breakage conservatively.
- Cap Tudo-funded points as a percentage of net revenue; merchant-funded points must be invoiced/settled on a defined cycle.
- Recalculate contribution monthly by rail and zone; stop or reprice any cohort with negative contribution after fixed-cost allocation.
- Do not use customer funds/settlement float to fund rewards or operations.

### 13.3 KPI dashboard and measurement plan

| KPI | Phase 1 target (recommended) | Phase 2–3 target (recommended) | Why it matters |
|---|---|---|---|
| Activated households (first verified obligation) | 500+ | 5,000+ across 3 zones | Supply/liquidity base |
| First payment conversion (verified → paid) | ≥40% | ≥55% | Onboarding quality |
| Time to first payment | ≤15 min median | ≤8 min median | Remove friction |
| Rent payment settlement success | ≥97% (excluding member insufficient funds) | ≥99% | Trust in core promise |
| Auto-reconciliation rate | ≥98% | ≥99.5% | Ops cost/ledger integrity |
| Autopay attach rate | ≥20% of active households | ≥40% | Retention/forecastability |
| Reward liability vs funding coverage | ≥100% | ≥110% | Solvency/accounting safety |
| Points redemption rate | Track baseline | ≥50% annualized | Perceived value |
| Expiry rate / breakage | Track | ≤15% of earned | Member value vs liability |
| Active merchants per 2 km zone | 30+ | 80+ | Density moat |
| Monthly redemption penetration | — | ≥15% of active households | Merchant loop activation |
| Merchant repeat-attribution rate | — | Improving quarter over quarter | Merchant ROI |
| Card application → activation | — | ≥50% | Card distribution efficiency |
| Card 30-day active rate | — | ≥60% | Engagement |
| Fraud loss (bps of TPV) | ≤5 bps | ≤3 bps | Risk control |
| CAC payback | — | ≤12 months | Scalable growth |
| Fee complaint rate | <1% | <0.5% | Trust |
| Data subject requests resolved on time | 100% | 100% | Compliance |

**Research/data instrumentation:** version every pricing, reward, and consent rule; log quotes/disclosures shown; separate payment intent, rail submission, and settlement events; daily ledger vs provider reconciliation; zone-level funnel without exposing individual spend outside authorized services.

---

## 14. Risks, open questions, and recommendations

### 14.1 Top risks and mitigations

| Risk | Description | Mitigation |
|---|---|---|
| Regulatory/licensing | Payments, card issuance, credit, CRB, e-money, AML, and privacy obligations vary by structure and market | Partner-first model; legal/regulatory opinion; documented roles; compliance committee; no credit/float outside licensed entities |
| Fee-free economics | M-Pesa/bank rail costs can exceed available margin; uncapped points worsen it | Signed tariff model, landlord SaaS/merchant/card revenue, capped points, monthly cohort contribution reviews, repricing triggers disclosed in terms |
| M-Pesa/platform concentration | Provider outage, rule changes, or commercial disputes disrupt core rent payments | Multi-rail fallback (bank/QR/alternate PSP), provider SLAs, status monitoring, reconciliation, contract exit plans |
| Fraud and social engineering | SIM swap, OTP phishing, fake QR, merchant collusion, payout diversion | Device binding/passkeys, step-up, bank/phone change holds, signed QR, OTP handshake, merchant risk scoring, payout allowlists |
| Credit risk (if card/Home Pass launched) | Losses, over-indebtedness, consumer harm | Partner underwriting, affordability caps, transparent APR/fees, full-payment defaults, hardship paths, fair collection practices |
| Reward liability inflation | Generous points outpace funding/redemption; accounting surprises | Lot-level ledger, funder tagging, caps, expiry, liability coverage KPI, monthly actuarial/accounting review |
| Privacy/re-identification | Neighbor-spend analytics or location data reveals sensitive behavior | k-anonymity/DP thresholds, sensitive-category exclusion, restricted analytics access, DPIA, opt-in, no raw peer views |
| Merchant adoption and quality | Merchants join but offers are unattractive or fraud-prone; poor customer experience | Hyperlocal field ops, quality bar, co-funded launch offers, clear merchant ROI dashboard, mystery shopping, category curation |
| Landlord adoption | Landlords prefer existing collections; reconciliation fear | Free tenant receipts, autopay visibility, settlement confirmation, property-manager dashboard, onboarding support |
| AI harms | Hallucinated bills/offers, biased ranking, prompt injection, privacy leak | Grounded tools only, explicit confirmation before payment, retrieval from approved content, red-team/eval, human escalation, audit |
| Security/supply chain | OTA compromise, SDK vulnerability, PAN/PII leak, insider access | Code signing/staged OTA, SBOM, minimal SDKs, vaulting, secrets management, pentests, least privilege, SIEM/IR playbooks |
| FX/inflation perception | KES-pegged points lose real value during inflation; members feel devalued | Clear KES value, periodic earn-rate review, fee-free core utility, avoid implying investment/stablecoin, transparent program changes |
| Competition | Banks, telcos, property managers, or super-apps copy rewards/rent bundle | Speed to density, merchant relationships, verified household graph, privacy trust, AI utility, exclusive landlord/merchant partnerships |

### 14.2 Open questions for Tudo leadership

1. **License/partner model:** Which licensed PSP/bank/issuer partners are contracted for collections, payouts, wallet safeguarding, and card issuance? Who is cardholder-system-of-record? What is Tudo's regulatory perimeter?
2. **Fee-free definition:** Is "fee-free residential rent" zero *tenant* Tudo fee, zero *all-in* cost including M-Pesa/bank provider fees, or a specific set of rails? Who absorbs provider costs? What external-method fees are acceptable?
3. **Card product:** Prepaid, charge, or credit? Partner-issued or own BIN later? Is the card a core acquisition product or an extension for online/external spend?
4. **Points economics:** What is the funded earn rate, expiry, breakage assumption, redemption catalog, and accounting treatment? Will merchants fund their own points or pay Tudo to fund?
5. **Pilot zone(s):** Which 2 km zones, landlord partners, and merchant categories? What density thresholds trigger expansion?
6. **Merchant settlement:** Instant/same-day vs T+1/T+2 M-Pesa/bank payouts? Who bears M-Pesa B2C/Paybill costs? How are refunds/clawbacks handled?
7. **Data residency and AI:** Where are data and AI inference hosted? Which model/provider, what data is used for training, and how is cross-border transfer handled under the DPA?
8. **Credit ambitions:** Is rent reporting/credit a near-term goal or a later partner-led product? What consumer-protection and affordability standards apply?
9. **Operating model:** In-house engineering vs partner platform; field merchant ops structure; customer support SLAs; dispute/chargeback staffing.
10. **Budget and timeline:** What CAC/contribution targets and runway define Phase 1 success?

### 14.3 30/60/90-day action plan

**Days 0–30 — Decide and de-risk**

- Finalize regulatory/partner map and shortlist PSP/bank/card partners; request tariffs, settlement SLAs, API docs, and security questionnaires.
- Choose pilot zone(s) based on household density, landlord openness, and merchant mix; interview 15–20 renters, 5 landlords, 20 merchants.
- Freeze v1 fee policy, TudoPoints rules, and data principles; draft DPIA and privacy notices.
- Select architecture baseline (modular monolith, PostgreSQL ledgers, provider adapters, outbox events) and threat model; define PCI scope with partner.

**Days 31–60 — Build the trust core**

- Implement identity/household/obligation/payment-intent/ledger/reward-lot schemas and APIs; build quote → pay → webhook → ledger → receipt flow with M-Pesa STK via partner in sandbox.
- Implement signed QR prototype and merchant onboarding flow; test anti-fraud handshake.
- Draft card program requirements and wallet-provisioning flow (partner-dependent); set up reconciliation harness and ledger invariants tests.
- Establish security baseline: passkeys/OTP, device binding, secrets management, log masking, dependency review, OTA release policy.

**Days 61–90 — Pilot-ready**

- End-to-end pilot in one zone with 3+ landlord/property-manager partners and 30+ merchants; run closed beta with 50–100 households.
- Measure: time to first payment, settlement success, auto-reconciliation, support contacts per 100 payments, fee comprehension, points clarity, merchant redemption.
- Launch read-only Neighborhood Pulse k-anonymity tests and AI bill assistant in constrained mode; run privacy/red-team review.
- Prepare go/no-go memo for Phase 1 public launch and card partner selection.

### 14.4 Bottom line

Bilt's playbook validates a durable pattern: **own the housing payment, wrap it in a trust-preserving credit/debit experience, make rewards stateful and visible, and turn the member into a local-merchant distribution channel.** For Tudo, the highest-value adaptation is not the credit card or the games; it is:

1. **A fee-transparent residential housing/utility rail** that settles reliably on M-Pesa/bank/KE-QR and produces verified receipts and proof.
2. **A KES 1-pegged, lot-level TudoPoints ledger** that is easy to understand and directly reduces rent/utility bills, funded by explicit partners rather than optimistic breakage.
3. **A zero-hardware 2 km merchant network** where rewards work via QR/M-Pesa and the card is welcome but optional.
4. **A privacy-safe neighborhood intelligence layer and AI household assistant** that create utility without exposing neighbors' spending.
5. **A partner-issued Tudo Card** that extends Tudo into card-accepting and online spend once the recurring household ledger is earning trust.

If Tudo executes those five in sequence, Bilt's model becomes more than a US credit-card story: it becomes a template for an inclusive, density-based household rewards network in East Africa.

---

## 15. Evidence ledger

### 15.1 REA Evidence records

| Evidence ID | What it covers | How used in this report |
|---|---|---|
| `ev_79b2a3ebfb3a021c3f32c4bb133dd52ead2098baf8aaf2b786484657c8f47100` | REA parent Evidence for Bilt marketing site JS analysis (55 chunks; 154/154 examined within view) | Web marketing/stack context; public-site confidence |
| `ev_661aa426c1198e63b1ea955cf064ee67c7ad1749c57d4d3aafeaa414c235029e` | REA web JS summary (`coverage=complete-within-view`) | Confirms scope/coverage of marketing-site review |
| `ev_32df4c1ed133585b27565f45559652ba09729aa7788615493555805d217ed386` | REA structure-only analysis of login/app JS: 112 parsed, 1,977,667 AST nodes, 1,031 findings, application coverage partial | Auth, route, CSP-origin, and client-config observations; limits documented |
| `ev_142d0d5f56974b83e739bc0f0f07d81943955973ebb94c7654855ab765a6771d` | APK signature summary; package/cert summary; verification `not_performed` | Authenticity confidence + declared certificate digest matching `assetlinks.json` |
| `ev_29c110dabc85411d0ce43aceae1d291ae63bb491be5b60cd0f19dc37980e3011` | APK signature parent Evidence | Artifact traceability |
| `ev_5056bb461054808c4166baf036d052a7dba0572b89da38317f6d2e00f3853d5d` | REA/JADX APK summary: package/version/SDK, 93 components, 2,548 ZIP entries, 9 DEX, 39,344 classes, Hermes bundle asset | Android platform and structure facts |
| `ev_a5d6cff9972a11987e6611ffc28cd144adfdf7dadb29b0739eb7aa66069fe0a5` | APK summary parent Evidence | Artifact traceability |
| `ev_d44ea7d7865aa14fdf3daa9c7a4209825f21db6d73c3de8ca146d344b9a6d799` | Manifest/component facet parent Evidence | Exported components, HCE services, deep-link filters |
| `ev_9fd57c68fc81cebd00dfbc46eece3c81dd005008f7beab295aac05be3843550a` | Manifest/component facet page | Component counts and exported surfaces |
| `ev_a48b7b8ee800d22afaf1b566dc65dd0e45c01f466b09dd0723dce523650cd094` | Native Bilt module inspection (device key/push provisioning/identity/camera modules) | Native module capabilities (`BiltDeviceKeyModule`, `BiltPushProvisioningModule`, etc.) |
| `ev_dcc671889820de2d66bdd0a92274b899a42baa2b8ac17fd51c11053c6f23135d` | Native Bilt module inspection | Same |
| `ev_d8888f168e89890ad3d08e9d9744f0af81a108631d9ae414aa4d16c08c7a415e` | Native Bilt module inspection | Same |
| `ev_0051054caed79de34599c891cd45c92b5f8cdc8bcf255757bdebfd4916bf4f2c` | Native Bilt module inspection | Same |
| `ev_151860a727feedf08002665c876ff37e866e0b8b23d26fdaf50e19bfe98ec17e` | REA class search for `BiltDeviceKeyModule` and nested classes | Keystore key/signing/attestation class structure |
| `ev_67359cc11e4461ecf8cde0e64a3d84ace9d0a8f241522193e6ca55c47890dc80` | REA class search for Sardine SDK classes (`com.sardine.ai.mdisdk.*`, `com.sardinesdk.*`) | Fraud SDK presence and native bridge |

> Evidence IDs refer to retained REA session records; artifacts are in the analysis workspace (`...\AppData\Local\Temp\opencode\bilt\`). Public-page observations are timestamped snapshots, not REA Evidence records.

### 15.2 Artifact and extraction inventory

| Artifact | Location (session temp workspace) | Key facts / sensitivity |
|---|---|---|
| Analyzed APK | `bilt\apk\Bilt-Rewards-4.210.0-APKPure.apk` | SHA-256 `e4960f1c...39ac6`; official-aligned; contains third-party SDK binaries and client-embedded config tokens — do not redistribute raw APK or unredacted extracts |
| Extracted assets | `bilt\apk\extracted\assets\` | `index.android.bundle` (Hermes), `app.config`, `app.manifest`, `sentry-external-modules.txt`, SDK assets; config contains project/runtime IDs (non-secret, but avoid unnecessary publication) |
| Hermes exact strings | `bilt\hermes-exact\strings-all.txt`, `strings-with-meta.json` | 196,681 exact strings; includes internal routes, hostnames, copy, and possibly secret-like values. Publish only filtered/redacted excerpts |
| Hermes path inventory | `bilt\hermes-exact\paths.txt` | 1,900 path-like strings; endpoint catalog source |
| Hermes URL inventory | `bilt\hermes-exact\urls-filtered.txt` | 1,060 URLs / 190 domains (filtered); redact query tokens/keys before reuse |
| GraphQL operations | `bilt\hermes-exact\graphql-operations.txt` | 145 named operations; content/config-heavy |
| Web login/app chunks | `bilt\web\js-login\` | 112 JS chunks (8,044,558 bytes); includes embedded client-side third-party keys/tokens (not quoted) |
| Web marketing chunks | `bilt\web\js\` | 55 chunks (2,565,544 bytes) |
| Public pages | `bilt\web\login.html`, `login.headers`, `card.html`, `neighborhood.html`, related snapshots | Product/marketing snapshot at research date; `rent-day-terms.html` snapshot is a PDF payload and was not used as HTML |
| Route inventory | `bilt\analysis\login-js-paths.txt` | 581 path-like route strings |
| REA web summary | `bilt\analysis\rea-web-js-summary.json` | Evidence and coverage metadata |
| Exact Hermes extractor | `bilt\scripts\extract-hermes-table.js` | Validated HBC v99 string-table parser; produces exact counts/strings without full decompilation |

### 15.3 Notable observed JS/module identifiers

| Observed module/path string | Relevance |
|---|---|
| `src/teams/platform/features/expo-update/helpers/types.ts` (`BiltExpoUpdateMetadata`) | OTA update metadata model and `cd-broadcast` continuous-deploy rule |
| `src/teams/member-marketplace` | Daily rewards and map-marker modules for dining, fitness, home-improvement, parking, pharmacy |
| `src/teams/member-loyalty/features/storefront` | Loyalty storefront/redemption experiences |
| `src/teams/payments/features/inn-pay` | Rent-split/checkout flow |
| `src/teams/payments/features/split-over-time` | Split-over-time payment flow |
| `src/teams/mortgage/features/property-risk` | Home-buying/property-risk feature |
| `src/teams/platform/features/nfc` and `@bilt-native/push-provisioning` | NFC/wallet provisioning native integration |
| `@biltorg/concierge-mobile`, `@biltorg/travel-core` | Concierge and travel domain packages |
| `../../services/escrow/escrow.thunk.js` | Loyalty escrow async flow |
| `../utils/isTokenExpired.js` | Token-expiry utility |
| `../bottom-tab-screens/NeighborhoodHomeScreen/NeighborhoodCategoryScreen` | Neighborhood category screen |
| `../../../services-query/trip-advisor-concierge.js` | Travel/concierge service query |
| `@vgs/collect-react-native`, `@dyneti/react-native-dyscan-vgs` | Card-data collection/vault and document-scan bridges |
| `@flexapp/flex-checkout-react-native`, `@lvble/sdk-react-native`, `@livly/access-rn` | Flex checkout and third-party live/access SDK bridges (observed package names) |

### 15.4 Hermes extraction methodology and limits

- The bundle header identified Hermes HBC version 99. The extractor parsed the string-table metadata and reconstructed fixed-width entries, UTF-8/UTF-16/overflow string storage, and identifier tables, producing counts (`176,824` functions, `196,681` strings, `4,750` UTF-16, `3,384` overflow, `92,313` identifiers). Counts were validated against the binary's declared tables.
- The extraction yields **strings and identifiers**, not function bodies or call graphs. A string's presence proves the literal exists in the bundle; it does not prove the associated feature is enabled, reachable, or used by the server.
- GraphQL operation extraction recovers names and query fragments embedded as strings; exact schema types beyond those fragments are not available.
- URL and path inventories were deduplicated; host-only or redacted representations are used where URLs could contain tokens, keys, or user identifiers.

### 15.5 Sanitization statement

- No bearer tokens, API keys, Unleash tokens, Sentry DSN keys, signing secrets, or certificate private material from the bundles are reproduced in this report.
- Endpoint paths and hostnames are quoted as capability evidence only; token-bearing URLs and query values are omitted or redacted.
- JSON examples in §12 are **synthetic Tudo examples**, not Bilt payloads or real customer data.
- Client-embedded third-party keys found in public web/mobile bundles should not be treated as confidential, but they should also not be amplified. Before sharing raw artifacts (JS chunks, APK assets, string dumps), redact token-like strings and secrets; rotate any credential discovered to belong to a live production system.

---

*End of report.*

