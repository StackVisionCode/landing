<div align="center">

<img src="docs/assets/banner.svg" alt="TaxOffix Landing" width="100%" />

<br />

<p>
  <img alt="Angular 21" src="https://img.shields.io/badge/Angular-21-DD0031?style=flat-square&logo=angular&logoColor=white" />
  <img alt="Angular SSR prerender" src="https://img.shields.io/badge/Angular_SSR-prerender-DD0031?style=flat-square&logo=angular&logoColor=white" />
  <img alt="TypeScript 5.9" src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white" />
  <img alt="Vitest 4" src="https://img.shields.io/badge/Vitest-4-6E9F18?style=flat-square&logo=vitest&logoColor=white" />
  <img alt="Tailwind CSS 3" src="https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" />
  <img alt="Zoneless" src="https://img.shields.io/badge/change_detection-zoneless-083645?style=flat-square" />
  <img alt="Node.js 24" src="https://img.shields.io/badge/Node.js-24-5FA04E?style=flat-square&logo=nodedotjs&logoColor=white" />
  <img alt="License: proprietary" src="https://img.shields.io/badge/license-proprietary-555555?style=flat-square" />
</p>

<p>
  <b>The public face of TaxOffix.</b><br />
  Product, pricing, sign-up, live demos and the office's subscription self-service — in one site.
</p>

<p>
  <a href="#-overview">Overview</a> ·
  <a href="#-pages">Pages</a> ·
  <a href="#-architecture">Architecture</a> ·
  <a href="#-security-by-design">Security</a> ·
  <a href="#-getting-started">Getting started</a> ·
  <a href="#-scripts">Scripts</a> ·
  <a href="#-quality">Quality</a>
</p>

</div>

---

## ✦ Overview

**TaxOffix** is a SaaS platform for tax and accounting offices. The **Landing** is its public site: it presents
the product, lets a new office pick a plan and create its workspace, books live demos, publishes the legal pages
and gives each office's administrator a place to manage the subscription.

It gives visitors and offices one place to:

- ✨ **Discover the product** — hero, product video, benefits, how it works, the app for clients, pricing and FAQ.
- 🚀 **Sign up** — choose a plan and billing cycle, pay, and finish creating the office from the email link.
- 🗓️ **Book a live demo** — pick a real time slot, then change or cancel it from the confirmation link.
- 🏢 **Manage the subscription** — plan, seats, add-ons, billing and office details, for the office's administrator.
- ⚖️ **Read the legal pages** — Terms of Service, Privacy Policy and Copyright (DMCA), served by the backend.

> [!NOTE]
> Brand name, legal name and domain are not hardcoded: they come from the platform settings and the host that
> serves the site, so changing domains does not need a rebuild.

---

## ✦ Pages

| Route | What it does | Rendering |
| --- | --- | --- |
| `/` | Home: hero, product video, benefits, team, how it works, the app for clients, pricing, FAQ, call to action | Prerendered |
| `/client-portal` | Product page for the Client Portal | Prerendered |
| `/register` | Sign-up with the plan, cycle and referral from the link | Client |
| `/register/payment-received` | Return from checkout; confirms the payment | Client |
| `/register/complete` | Finish creating the office from the email link | Client |
| `/demo` · `/demo/manage` | Book a live demo · change or cancel it | Client |
| `/account/*` | Subscription self-service: overview, plan, seats, add-ons, billing, office | Client |
| `/terms` · `/privacy` · `/dmca` | Legal pages loaded from the backend | Client |

Routes that read the link, the session or live data render in the browser, so the build never bakes an empty state
into them. Unknown routes show a client-side 404.

### Design principles

- **Fast first paint.** The home and the Client Portal page are prerendered to static HTML.
- **Real data, never baked.** Prices, demo slots and legal documents always come from the API at runtime.
- **One brand source.** Every public host and the brand name derive from the platform settings.
- **Bilingual.** English and Spanish, with the visitor's choice remembered.

---

## ✦ Architecture

The landing is a **static site with a typed client** for the TaxOffix API. In production it calls
`https://api.<domain>`; on `localhost` it calls the local gateway (`http://localhost:5047`).

| Layer | Choice |
| --- | --- |
| Framework | **Angular 21** — standalone components, zoneless change detection, signals |
| Rendering | **Angular SSR** in static output mode: prerendered home and product page, client rendering for the rest (`app.routes.server.ts`) |
| Styling | **Tailwind CSS** and Ionicons |
| i18n | A small signal-based translation store with English and Spanish copy (`core/i18n`) |
| Phone input | **intl-tel-input** with country selector |
| Tests | **Vitest** + jsdom through the Angular test builder |

---

## ✦ Security by design

- **Bot-protected forms.** Sign-up always asks for a Cloudflare Turnstile challenge, and sign-in asks for it after repeated failures, when the platform has it turned on.
- **Administrators only.** The subscription area lets in only the office's administrator; the server rejects everyone else as well.
- **Two-step verification.** Account sign-in asks for the second factor, and a trusted device can skip the code next time.
- **Terms first.** When the current terms are not accepted yet, the administrator accepts them here before going on.
- **Sessions that end.** The account session follows the platform's session policy and signs out after inactivity.
- **No secrets in the build.** The site ships only public settings; everything sensitive stays on the server.

> [!IMPORTANT]
> Found a security issue? Please **do not open a public issue**. Contact the maintainers privately so it can be fixed before disclosure.

---

## ✦ Getting started

### Prerequisites

- **Node.js 24** and **npm 11** (pinned in `package.json`)
- A running TaxOffix backend (API gateway) for prices, sign-up, demos and the account area

### Install and run

```bash
npm ci
npm start          # ng serve -> http://localhost:4201
```

The port is fixed so the CRM (`4200`) and the Client Portal (`4300`) can run next to it; the CRM sends its
`/register*` links and the plan picker here.

### Deploy

A multi-stage `Dockerfile` builds the site and serves the static output (`dist/landingpage/browser`) with Nginx
(`nginx.conf`). Pushes to `main` trigger `.github/workflows/deploy.yml`.

---

## ✦ Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Dev server with live reload on port 4201 |
| `npm run build` | Production build into `dist/`, with the prerendered pages |
| `npm run watch` | Development build that rebuilds on every change |
| `npm test` | Unit tests with Vitest |
| `npm run serve:ssr:landingpage` | Serve the built output with the Node server (local check) |

---

## ✦ Quality

Before opening a pull request, run:

```bash
npx ng test --watch=false
npm run build
```

**How we test**

- Components and stores are tested with Vitest and jsdom, including the sign-up, demo booking and account flows.
- `npm run build` also prerenders the static pages, so a broken prerender fails the build.

---

## ✦ Project structure

```text
src/
├── app/
│   ├── landing/        # home sections (ui/), pages (components/) and demo booking (public-booking/)
│   ├── account/        # subscription self-service: shell, pages and shared pieces
│   ├── core/           # account, auth, config, http, i18n, onboarding, phone, plans, demo booking, referrals
│   ├── shared/         # UI kit and loaders
│   ├── app.routes.ts
│   └── app.routes.server.ts   # what is prerendered and what renders in the browser
public/                 # images, video and brand assets
docs/assets/            # images used in this README
```

---

<div align="center">

<sub><b>TaxOffix Landing</b> · Proprietary and confidential · © TaxOffix. All rights reserved.</sub>

</div>
