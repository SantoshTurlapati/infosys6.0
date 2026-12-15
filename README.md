# FarmChainX | Agricultural supply tracker

Open docs/index.html in Chrome or run python -m http.server 8080 --directory docs and browse http://localhost:8080. No build step. This edition replaces the starter Java/H2 app with browser JavaScript, Supabase Auth and PostgreSQL. The original repo can keep its starter files at the root.

## Publish

1. In a new Supabase project run schema.sql once through SQL Editor. Use email/password authentication with email confirmation. Set the Auth Site URL to https://santoshturlapati.github.io/infosys6.0/ if using the repository below.
2. In docs/config.js set endpoint to the HTTPS project URL without a trailing slash and key to the publishable key beginning sb_publishable_. Never include a secret key, database password or service role key. Empty settings enable demo-only mode.
3. Copy docs and the support files into the main branch of SantoshTurlapati/infosys6.0, preserving the docs folder. In Settings → Pages select Deploy from a branch, main, /docs and Save. Check the deployment status and open the published URL.
4. Verify account A can register, confirm email, sign in and save a shipment. Sign out, create account B and verify the first row is invisible. Sign in again as A to verify persistence. Check that the anonymous API cannot list records. Do this before using real information.

## Scope and tradeoffs

The public demo stores fictional records in localStorage. Private mode uses tab-scoped session storage and validates the account on refresh. Sign in again after expiry. The public home page offers separate registration, sign-in, password reset and demo flows. Reload and sign in to see updates from other devices. Concurrent edits are last-write-wins. Deleting a row also removes its history. No automatic backups, recovery UI or shared team access are included. For sensitive use, isolate hosting from unrelated same-origin apps, configure email delivery and abuse controls, and review access and retention first.

Insights uses absolute modified Z-scores on shipment weights grouped by crop. It includes the current shipment in the sample and falls back to the starter 1,000 kg threshold for sparse or constant data. This is a statistical screening tool. Flags require human review. The reference chart uses nine selected Indian national crop totals from the [2023–24 final estimates](https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=2058534), separate from the demo records. The animated illustration uses CSS perspective and a generated WebP.

## Tests

Run npm install --no-save @electric-sql/pglite@0.6.3 and node test.mjs for isolated PostgreSQL tests with simulated Auth. Run pip install playwright then python -m playwright install chromium and python browser_test.py for demo checks. These do not exercise hosted Supabase.

## Resume

Built FarmChainX, a responsive agricultural shipment tracker with stage history, CSV export, crop-specific anomaly detection and PostgreSQL row-level access policies. Tested browser workflows and cross-account isolation locally.
