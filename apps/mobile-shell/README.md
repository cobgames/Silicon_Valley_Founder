# Project Sanctuary Mobile Shell (Capacitor iOS)

This shell packages the existing Web app for iOS, keeps the same account/wallet backend, and verifies IAP receipts through:

- `POST /api/mobile/wallet/iap/verify`

## Quick start

1. Install dependencies:
   - `cd /Users/maxb/Documents/cob_projects/Silicon_Valley_Founder/apps/mobile-shell`
   - `npm install`
2. Build Web assets:
   - `npm run build:web`
3. Sync iOS shell:
   - `npm run sync:ios`
4. Open Xcode:
   - `npm run open:ios`

## IAP flow

1. Native IAP plugin completes purchase and returns transaction info.
2. Call `src/iapVerifyBridge.js#verifyIapAndCreditWallet`.
3. Backend validates idempotency and credits unified wallet ledger.
4. H5/PC/iOS wallet state remains consistent under the same account.

## Compliance switch

If App Review requires a temporary split wallet model, guard cross-wallet spending behind a backend feature flag (do not change the client contract).
