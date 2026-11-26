# AI for Everyone

A responsive, illustrated learning site that introduces AI to non-technical learners through 53 guided, one-hour lessons (about 53 hours total). Topics include AI basics, agents and harnesses, multimodal media, Microsoft Foundry, VS Code, immersive AI project studios, dedicated three-lesson website and C++ vibe-coding tracks for beginners, and a six-lesson path on monetizing AI.

The redesigned course experience includes personalized next-lesson recommendations, outcome-based learning paths, full-library search, completion and path filters, saved lessons, private per-lesson notes, and clear progress indicators. Six existing lessons have touch-friendly iPad or iPhone guidance. In addition, six new device-focused lessons provide three in-depth iPad workflows (AI-assisted study, visual creation, and presentations) and three iPhone workflows (camera and vision, dictation and voice AI, and a pocket AI notebook).

The **Monetize AI responsibly** path uses dated, sourced figures and established frameworks to show how AI creates and captures value: an AI value map, seat/usage/outcome pricing models, Salesforce Agentforce pricing and ROI, unit economics, selling through Salesforce AgentExchange and the Microsoft and AWS marketplaces, and a pilot-to-scale monetization plan with FTC guardrails on AI claims. Its lessons include a key-data panel that links each figure to its official source. Two lessons also include an in-browser pricing and ROI calculator; its presets use Salesforce's published examples and clearly labeled fictional scenarios. Vendor prices change, so each panel shows the date it was checked; calculator inputs are not saved or sent anywhere.

Each lesson includes learning objectives, an explicit 60-minute study plan, substantive explanations, a worked example, an ungraded guided-study activity, and reflection prompts. Practical lessons also include step-by-step build labs and checkpoints. Lessons link to current first-party documentation for relevant products. Learner answers, private notes, and saved-lesson choices are not collected or graded.

The pre-rewrite site snapshot is preserved in `services/web-original`; generated folders and local secrets were intentionally excluded from that copy.

## Run the frontend locally

```powershell
npm install
npm run dev
```

The course requires sign-in, including when opened from a direct lesson link. Without the Entra settings below, the site stays locked; there is no guest or offline entry point.

**Want to see everything without setting up sign-in?** With the dev server running (`npm --prefix services\web run dev`), open [the full course preview](http://localhost:5173/preview.html?course=full) to browse all 53 lessons, learning paths, and iPad/iPhone filters. You can also choose **Preview the full course locally** on the local sign-in screen. If Vite prints a different port, use that port. This view loads the curriculum directly from `services/api/src/course` and works only on the Vite dev server at `localhost`, `127.0.0.1`, or `[::1]`. It does not use Entra or the API, and progress resets on refresh.

For a quick layout demo, [the sample preview](http://localhost:5173/preview.html) shows two fictional lessons in the same dashboard and reader: [make a seed-swap invitation with ChatGPT and Keynote on iPad](http://localhost:5173/preview.html#lesson/sample-sketch), then [draft its accompanying message on iPhone](http://localhost:5173/preview.html#lesson/sample-caption). The previews provide instructions; they do not generate images, send messages, or save changes. `preview.html` is excluded from production builds, so a deployed site still serves the curriculum only to signed-in users.

To see paid access without Azure or Stripe, open the full preview as a [free learner](http://localhost:5173/preview.html?course=full&plan=free), a [paid member](http://localhost:5173/preview.html?course=full&plan=paid), or an [administrator](http://localhost:5173/preview.html?course=full&plan=free&admin=1). The preview applies the same lesson-locking rules as the API. Card and crypto checkout are simulated (no payment), and price and member changes are kept in memory until you refresh.

## Sign-in and synced progress

Signed-in learners can sync completed lesson IDs through Entra External ID, an Azure Functions API, and Azure Table Storage. The app supports the providers configured in the External ID tenant: Google, Apple, and personal Microsoft accounts. **The personal-Microsoft custom OIDC federation must be configured and verified in the target tenant; this repository does not provision identity providers or their credentials.** Provider secrets belong in the Entra portal, never in source control.

Configure an External ID external tenant and:

1. Register the SPA and API as separate applications. Add `http://localhost:5173/auth-callback.html` and the corresponding production HTTPS callback as SPA redirect URIs. This dedicated page returns MSAL popup results without changing the learner's lesson URL. Expose the API delegated scope `progress.manage` and grant the SPA permission to request it.
2. Create and configure an External ID sign-up/sign-in user flow. Add Google and Apple using the tenant's provider setup. Add the personal Microsoft provider as a custom OIDC provider restricted to consumer Microsoft accounts, then verify sign-in end to end before relying on it.
3. Set the exact External ID tenant, issuer, app IDs, scope, and API URL in the local environment files. The issuer must match the API app's access-token `iss` claim; the API audience must match its `aud` claim.

Create `services/web/.env.local` from `.env.example` and fill in the values:

```dotenv
VITE_ENTRA_CLIENT_ID=<spa-app-client-id>
VITE_ENTRA_AUTHORITY=https://<tenant-subdomain>.ciamlogin.com/<tenant-id>
VITE_PROGRESS_API_SCOPE=api://<api-app-client-id>/progress.manage
VITE_PROGRESS_API_URL=http://localhost:7071/api
```

Create `services/api/local.settings.json` from `local.settings.example.json` and fill in `ENTRA_ISSUER`, `ENTRA_TENANT_ID`, `ENTRA_API_AUDIENCE`, `ENTRA_CLIENT_ID`, and `ENTRA_REQUIRED_SCOPE`. For local Table Storage, keep the example `UseDevelopmentStorage=true` connection strings and start Azurite. Install Azure Functions Core Tools v4 to run the API.

In separate terminals:

```powershell
# services/api
npm install
npm start
```

```powershell
# services/web
npm install
npm run dev
```

Alternatively, configure a development Azure Storage account for the API. Do not commit `.env.local` or `local.settings.json`.

### Azure API deployment

The Bicep template in `services/api/infra/main.bicep` provisions the Functions app, its host storage, a separate progress Table Storage account, Application Insights, and a managed-identity table role assignment. It does not configure Entra applications/providers or deploy the frontend. Set the API app settings from the Bicep parameters, deploy the compiled API with Azure Functions Core Tools, and host the built frontend separately. Set its production `VITE_PROGRESS_API_URL` and Entra values before building. Configure the exact frontend origin in `webOrigin` for API CORS.

Deploy the updated Functions API and **only** the new `services/web/dist` as the frontend. Remove old public builds/bundles and invalidate any CDN copies: earlier builds contained the course text. Never publish the repository, API sources, or `services/web-original` as static files. The existing Azure Static Web Apps configuration additionally requires a host-authenticated session for static requests; that host policy does not replace the API token check.

The host uses a separate OpenID Connect app registration in the External ID tenant. Static Web Apps Standard is required. Set `AI_CLASS_HOST_CLIENT_ID` and `AI_CLASS_HOST_CLIENT_SECRET` in the Static Web App environment, link the host registration and SPA to the sign-in user flow, and register `https://<site>/.auth/login/class/callback` as a web redirect URI. Keep the host secret out of source control and rotate it before it expires. For another tenant, update the OpenID configuration URL in `public/staticwebapp.config.json`.

The MSAL popup callback and its `auth-callback-*` and `Configuration-*` script assets are anonymous so the identity provider can return to them without a host sign-in redirect. Verify those asset routes when changing the frontend build or MSAL version; course data remains protected by the API.

`GET /api/course` returns the course outline and access status after the API validates the token's signature, expiration, tenant, issuer, audience, SPA client, and delegated scope. Full lesson text and guides are fetched one lesson at a time from `GET /api/course/lessons/{lessonId}`; the API checks the signed-in account's current access on every request and returns only that lesson with `Cache-Control: private, no-store`. The frontend and service worker do not persist lesson responses. The progress API derives the storage key from the verified token rather than accepting a user ID from the browser. Only completion identifiers and timestamps are synchronized; prompts, notes, and exercise answers are not collected.

Each delivered lesson displays a visible account-specific watermark using the final eight characters of the opaque course account ID. The API also writes `course.lesson.read` and `course.lesson.denied` events to Application Insights, using the opaque account ID and lesson ID—not the learner's name, email, or token. The default Application Insights retention is 30 days. Disclose this pseudonymous lesson-access logging in the production privacy notice and set retention to match your policy.

To investigate possible bulk downloads, run this query in the Application Insights Logs view. It lists accounts that requested 20 or more distinct lessons in a 10-minute bucket; use it as an alerting signal and tune the threshold for normal learner behavior. Connect a scheduled log alert to an Action Group for notifications. This monitoring does not automatically block accounts.

```kusto
traces
| extend event = parse_json(message)
| where tostring(event.event) == "course.lesson.read"
| summarize requests = count(), distinctLessons = dcount(tostring(event.lessonId))
    by accountId = tostring(event.accountId), bin(timestamp, 10m)
| where distinctLessons >= 20
| order by timestamp desc
```

These controls limit access before purchase and make casual redistribution more traceable; they cannot prevent a paying learner from copying content they can view. Add clear, counsel-reviewed license terms and a copyright/takedown process. No browser-based watermark or API design can guarantee that an authorized reader will not reproduce the material.

New saved lessons and private notes are stored separately for each signed-in account on this browser. Older unscoped notes and bookmarks are left untouched and are not displayed or assigned to another learner. The existing one-time import of legacy completion IDs is unchanged.

## Paid access and pricing

The course supports a freemium model. Administrators set the price and manage paid members on the **Manage access** page in the site header.

- **Access mode.** *Open course* (the default) lets every signed-in learner read every lesson, so existing deployments are unchanged until an administrator switches to *Paid course*. In paid mode, the chosen free learning paths stay open (by default *Understand the essentials*: 10 of 53 lessons). Everything else requires full access.
- **Price.** Set the product name, amount, and currency, and choose between a one-time payment (lifetime access), a monthly subscription, or a yearly subscription. The console shows what learners will see before you save. Learners see saved changes within about 30 seconds.
- **Paid members.** Stripe and Coinbase purchases appear automatically. To grant access by hand (invoices, bank transfers, teams, scholarships, complimentary seats), paste the learner's account ID. Learners can copy their ID from the free-plan banner or any locked lesson. You can add a note and an optional end date, and revoke or restore access later.

Lessons are locked on the server. For a free-plan learner, `GET /api/course` returns course outlines and access status; `GET /api/course/lessons/{lessonId}` returns full text, examples, guides, labs, and device tips only for a free lesson or after membership is verified. Administrators can fetch every lesson through the same endpoint.

**Making someone an administrator.** Use one of these two options:
- Define an app role named `Course.Admin` on the API app registration (override the name with `ENTRA_ADMIN_ROLE`) and assign it to the administrator in Entra.
- Or, to bootstrap the first administrator, set `COURSE_ADMIN_ACCOUNT_IDS` to a comma-separated list of account IDs. Your own ID is shown on the free-plan banner and in the admin console.

**Online checkout with Stripe (optional).** Without Stripe or Coinbase keys, learners see "send your account ID to the administrator" in place of a pay button, and you grant access by hand. To enable card payments:

1. Set `STRIPE_SECRET_KEY` (an `sk_` or restricted `rk_` key) and `WEB_ORIGIN` (the site's public origin, used for the return URLs) in the API settings, or the `stripeSecretKey` and `webOrigin` Bicep parameters.
2. In the Stripe Dashboard, add a webhook endpoint at `https://<function-app>/api/billing/webhook` (the Bicep output `stripeWebhookUrl`). Subscribe it to `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `customer.subscription.updated`, and `customer.subscription.deleted`.
3. Set the endpoint's signing secret as `STRIPE_WEBHOOK_SECRET` (`stripeWebhookSecret` in Bicep). The pay button appears only after all three settings are present.

Checkout uses the current price from the console; there are no Stripe products or prices to maintain. Access is granted only from a webhook with a valid signature, never from the browser's return page. After paying, learners return to the site, and lessons unlock as soon as the webhook arrives. The course stores only the learner's account ID, Stripe customer and subscription IDs, and the administrator's note; it stores no names, emails, or card details.

Things to know:
- **Revoking a subscriber.** Also cancel the subscription in Stripe; a later subscription update from Stripe can restore access.
- **Refunds.** Issue the refund in Stripe, then revoke the member in the console.
- **Price changes.** They apply to new purchases only; existing subscriptions keep their Stripe price.
- **Stablecoins through Stripe.** Stripe can also accept USDC and other stablecoins in the same checkout, settled to you in USD. Request the *Stablecoins and Crypto* payment method in the Stripe Dashboard (US businesses; not available in New York). No code change is needed.

**Crypto checkout with Coinbase Business (optional).** Learners can pay in USDC to your Coinbase account. This works with or without Stripe: when both are configured, learners see *Pay with card* and *Pay with crypto (USDC)*. Coinbase Commerce closed on March 31, 2026; this integration uses its replacement, [Coinbase Business](https://www.coinbase.com/business), which is available to businesses in the US and Singapore. Coinbase shows your processing fee when you create a payment link.

1. In the [Coinbase Developer Platform](https://portal.cdp.coinbase.com/) project linked to your Coinbase Business account, create a **Secret API key**. Under advanced settings, choose the **ECDSA** signature algorithm. Set `COINBASE_API_KEY_ID` to the key name (`organizations/…/apiKeys/…`) and `COINBASE_API_KEY_SECRET` to the private key. A PEM key may be stored on one line with `\n` separators. Ed25519 keys are also accepted.
2. Create a webhook subscription for `https://<function-app>/api/billing/coinbase-webhook` (the Bicep output `coinbaseWebhookUrl`) with the [CDP CLI](https://docs.cdp.coinbase.com/coinbase-business/payment-link-apis/webhooks):
   ```powershell
   cdp data webhooks subscriptions create description="Course access" 'eventTypes:=["checkout.payment.success","checkout.payment.failed","checkout.payment.expired","checkout.refund.success"]' target.url=https://<function-app>/api/billing/coinbase-webhook target.method=POST isEnabled:=true
   ```
3. Set the `metadata.secret` value from the response as `COINBASE_WEBHOOK_SECRET`. Also set `WEB_ORIGIN`. In Bicep, use `coinbaseApiKeyId`, `coinbaseApiKeySecret`, and `coinbaseWebhookSecret`. The crypto button appears only after all settings are present.

Each crypto purchase creates a single-use Coinbase checkout for the current console price. USD, EUR, GBP, and SGD prices are converted to USDC by Coinbase; if Coinbase rejects your currency, the learner sees an error and can pay by card instead. Access is granted only from a webhook with a valid signature that reports a completed payment. Crypto payments don't renew automatically: with a monthly or yearly price, one payment opens the course for one month or one year, and the learner pays again to extend. A one-time price gives lifetime access. Refunds made in Coinbase end the learner's access automatically. Coinbase returns learners to the site only when `WEB_ORIGIN` uses HTTPS; on `http://localhost`, they see Coinbase's receipt page instead.

## Publishing to app stores

The site now has an installable PWA shell, an offline screen, and a public `/install.html` page for store packaging. Course content still requires sign-in. Store builds should start at `/launch.html?store=<channel>`: this anonymous page saves the storefront channel before the sign-in redirect, so the app can apply the correct payment policy afterward. The supported values are `microsoft`, `google-play`, `apple`, and `amazon`.

These are separate publishing projects, not one-click uploads. Create each store's developer account, configure its package/bundle ID and products, build and sign its package, complete its listing and privacy declarations, and submit it for review. The Google and Apple purchase verifiers are implemented, but this repository does not include signed store packages or the Apple native bridge; those need to be created and tested in each store's tooling before release.

### Microsoft Store (Windows)

For a non-game Windows app, Microsoft allows a secure third-party payment provider; its current documentation says developers can keep 100% of revenue when using their own commerce platform. This channel therefore uses the existing Stripe/Coinbase web checkout, not Microsoft Store Billing. New individual developer accounts can register without a fee through Microsoft's current individual onboarding flow; business account requirements differ.

1. Reserve the app name in [Partner Center](https://partner.microsoft.com/dashboard).
2. In [PWABuilder](https://www.pwabuilder.com/), enter `https://<site>/install.html`, review the report, and generate the Windows MSIX package. Set its start URL to `https://<site>/launch.html?store=microsoft`.
3. Submit the MSIX and store listing through Partner Center. During submission, disclose that the app uses a secure third-party purchase API.
4. Test Entra sign-in, checkout returns, and the app's windowed layout in the packaged app, not only in a desktop browser.

See Microsoft's [PWA publishing guide](https://learn.microsoft.com/en-us/microsoft-edge/progressive-web-apps/how-to/microsoft-store), [developer registration details](https://learn.microsoft.com/en-us/windows/apps/publish/whats-new-individual-developer), and [current Store policies](https://learn.microsoft.com/en-us/windows/apps/publish/store-policies). Microsoft's commerce has separate fees if you choose to use it instead of the website checkout.

### Google Play (Android)

Google Play generally requires Play Billing for digital course access. The TWA integration uses the Digital Goods API to show the Play price and restore purchases, and the Payment Request API to open Play Billing. From June 30, 2026, Google documents a 10% service fee on the first $1 million of annual earnings and on auto-renewing subscriptions, plus a 5% billing fee in the US, UK, and EEA; rates for other transactions, regions, and programs vary. Check the [current Play fee schedule](https://support.google.com/googleplay/android-developer/answer/112622) and [US alternative-billing rules](https://support.google.com/googleplay/android-developer/answer/16497028) before launch. This integration uses Play Billing, not external payment links.

1. Create a Play Console app and add the course as a one-time product or subscription. Set the store's product price there; the app displays the localized price reported by Google Play.
2. Create a Google Cloud service account, enable the Google Play Developer API, and grant the account the Play Console permissions required to view financial data and manage orders.
3. Configure the API's `GOOGLE_PLAY_PACKAGE_NAME`, `GOOGLE_PLAY_PRODUCT_ID`, `GOOGLE_PLAY_PRODUCT_TYPE` (`one-time` or `subscription`), and `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` settings. The corresponding Bicep parameters are `googlePlayPackageName`, `googlePlayProductId`, `googlePlayProductType`, and `googlePlayServiceAccountJson`. The Google API verifies every purchase server-side and acknowledges new purchases; unacknowledged purchases can be refunded after three days.
4. Package a Trusted Web Activity with [Bubblewrap](https://github.com/GoogleChromeLabs/bubblewrap). Initialize from `https://<site>/manifest.webmanifest`, enable `playBilling` in `twa-manifest.json`, set the launch URL to `https://<site>/launch.html?store=google-play`, then run `bubblewrap update` and `bubblewrap build`.
5. Publish Digital Asset Links at `https://<site>/.well-known/assetlinks.json`, using the SHA-256 signing certificate fingerprint for the app signing key that Google Play uses. The route is public, but no placeholder `assetlinks.json` is shipped; generate and publish the real file after configuring Play App Signing.
6. Upload the signed Android App Bundle and complete Play Console review. Test purchases with a Play license tester and a real TWA installed from a test track.

References: [Google's TWA Play Billing guide](https://developer.chrome.com/docs/android/trusted-web-activity/receive-payments-play-billing/), [Digital Asset Links](https://developer.android.com/training/app-links/verify-android-applinks), and [Play Console service fees](https://support.google.com/googleplay/android-developer/answer/112622). Google Play access is rechecked with the Developer API when a signed-in learner next loads or refreshes the course; this is not a real-time refund notification.

### Apple App Store (iPhone and iPad)

Access to digital course content is an in-app purchase. This app's iOS policy uses StoreKit only and deliberately shows no Stripe, Coinbase, invoice, or external-payment instructions. Existing web members can sign in to access the course, but the iOS app also offers its own in-app purchase. The Apple Developer Program is $99 USD per year. Eligible developers in the [App Store Small Business Program](https://developer.apple.com/app-store/small-business-program/) pay 15% commission; other rates depend on the program, region, and subscription terms. Apple also requires apps to provide utility beyond a repackaged website, so store approval is not guaranteed for a thin wrapper.

1. Enroll in the [Apple Developer Program](https://developer.apple.com/programs/), create the iOS app in App Store Connect, and create a non-consumable product for lifetime access or an auto-renewable subscription. Configure the product's localized price in App Store Connect.
2. Create an App Store Connect In-App Purchase API key. Configure `APPLE_BUNDLE_ID`, `APPLE_PRODUCT_ID`, `APPLE_ISSUER_ID`, `APPLE_KEY_ID`, and `APPLE_PRIVATE_KEY`; the Bicep parameters have the matching names in camel case.
3. Use [PWABuilder's iOS package](https://www.pwabuilder.com/) with `https://<site>/install.html` and set `rootUrl` to `https://<site>/launch.html?store=apple`. Add the Entra sign-in origins (`<tenant>.ciamlogin.com` and `login.microsoftonline.com`) to the wrapper's allowed origins and `WKAppBoundDomains`, respecting the wrapper's domain limit.
4. **Connect the StoreKit bridge in the native wrapper.** The web client expects WebKit handlers named `iap-products-request`, `iap-purchase-request`, and `iap-transactions-request`, and the corresponding `iap-products-result`, `iap-purchase-transaction`, `iap-purchase-result`, and `iap-transactions-result` events. The purchase handler must pass `productID`, `quantity`, and the `userUUID` app-account token to StoreKit. The stock package is not configured by this repository, so implement and test this bridge in the generated Xcode project before submitting.
5. Build and sign with Xcode on a Mac, then test sandbox purchases and restores in TestFlight before App Review.

The backend verifies transactions with Apple's [Get Transaction Info API](https://developer.apple.com/documentation/appstoreserverapi/get-transaction-info) and checks current subscription status. Store refunds/revocations are detected when the backend next rechecks an account; App Store Server Notifications are not wired up yet, so changes are not guaranteed to appear immediately.

### Amazon Appstore (Fire devices)

Amazon discontinued Appstore support for non-Amazon Android devices on August 20, 2025; the Appstore remains on Fire tablets and Fire TV. Amazon requires its In-App Purchasing API for digital goods. This integration intentionally has **no purchase option** in the Amazon build: it suppresses all checkout and invoice references and only allows an already-paid learner to sign in. The app does not yet include Amazon IAP.

1. Create an Amazon Developer account and an app listing targeting Fire OS devices. Amazon accepts Fire OS APKs or AABs; the old non-Amazon Android listing is not a target.
2. Package and test a Fire-compatible Android app with start URL `https://<site>/launch.html?store=amazon`. Validate sign-in and the web runtime on actual Fire hardware; this repository does not create or sign that binary.
3. Submit it through the [Amazon Appstore Developer Console](https://developer.amazon.com/apps-and-games/appstore). Do not add a website checkout or other external payment route to the Amazon build. If you later want in-app sales, implement and test Amazon's native IAP SDK and verify its current terms first.

Amazon's default revenue share is 70/30; eligible developers earning less than $1 million in annual revenue can receive an 80/20 share through the [Small Business Accelerator](https://developer.amazon.com/docs/reports-promo/small-business-accelerator.html). See Amazon's [device availability announcement](https://developer.amazon.com/apps-and-games/blogs/2025/02/upcoming-changes-to-amazon-appstore-for-android-devices-and-coins-program) and [digital-goods IAP requirements](https://developer.amazon.com/docs/in-app-purchasing/iap-faqs.html).

### Release checks and current limitations

- Confirm the store package and API use the same Play package name or Apple bundle ID, and that each store product ID exactly matches the corresponding API setting.
- Check `/launch.html`, `/manifest.webmanifest`, `/sw.js`, `/offline.html`, icons, and `/.well-known/assetlinks.json` are publicly reachable. Never make course or API data anonymous to make packaging work.
- Test sign-in inside each actual store package. Some federated sign-in providers block embedded webviews; Entra email/password and the production redirect flow must be tested on-device.
- The Google and Apple flows can be exercised in `http://localhost:5173/preview.html?course=full&plan=free&store=google-play` or `&store=apple`; those preview purchases are simulated, not connected to a store. Microsoft and Amazon previews show their respective checkout policies.
- No Microsoft, Google, Apple, or Amazon package has been built or submitted from this workspace. Refund processing for Google and Apple currently depends on a later signed-in course access check; store server notifications are a follow-up.

- **Storage.** Access settings and memberships live in the `CourseAccess` table (`AZURE_ACCESS_TABLE_NAME`) in the progress storage account.

## Build and lint

```powershell
npm run build
npm run lint
```
