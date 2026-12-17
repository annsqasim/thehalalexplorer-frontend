# Packages marketplace and agency inquiries

Licensed travel agencies list packages on The Halal Explorer and travellers send them inquiries. Packages cover Umrah and Hajj, family tours (for example Naran, Kaghan, Hunza and Kashmir), Islamic heritage tours, halal holidays and day trips. We never sell packages, take payments or hold customer money: we are a listing and lead platform. Revenue comes later from per-inquiry fees, monthly listing fees and featured packages.

This started as an Umrah-only module (the first version of this spec). It was generalised because agencies and travellers asked for family tours and other trips, and no packages had been published yet, so no data was migrated.

## Goals

- Travellers browse packages by type, departure city, destination, month, trip length, budget, hotel level and family-friendliness, and send an inquiry in under a minute.
- Agencies apply through a public form. We verify their licence (and their Saudi partner for Umrah and Hajj) before anything goes live.
- Agencies get every inquiry by email straight away, plus a WhatsApp button for the traveller.
- Every inquiry is stored in Sanity, so we can count leads per agency and bill on them later.
- Works for Pakistan (PKR, departures from Pakistani cities) and Singapore (USD for now).

## Non-goals (for now)

- No bookings, no payments, no traveller accounts.

## Phases

| Phase | Scope | Status |
| --- | --- | --- |
| 1. Marketplace | Generic `tourPackage` schema, `/packages` with type filters, package and agency pages, inquiry form and API, email to agency | Done |
| 1b. Agency applications | Public `/agencies/join` form creates a pending agency in Sanity; we verify and approve in Studio and enter their packages | Done |
| 2. Agency portal | Approved agencies sign in at `/partner`, create and edit their own packages (saved as Sanity drafts until we publish), pause them, see their inquiries and update their status | Done |
| 3. Monetise | Free while we launch, then per-inquiry fee or monthly plan; paid featured packages; monthly lead report per agency | Later |

## Sanity schemas

The schemas live in the `thehalalexplorer-cms` repo (`schemaTypes/`). Package types are defined once in `schemaTypes/packageCategories.js` and mirrored in `PACKAGE_CATEGORIES` in `src/lib/packages-format.ts`; keep the two in sync.

### Package types

| Value | Label | Notes |
| --- | --- | --- |
| `umrah` | Umrah | Hotels show distance to the Haram; agency needs a Saudi partner |
| `hajj` | Hajj | Same as Umrah |
| `family-tour` | Family tour | e.g. Naran, Kaghan, Hunza, Swat, Kashmir |
| `heritage-tour` | Islamic heritage tour | e.g. Istanbul, Andalusia, Uzbekistan, Al-Aqsa |
| `holiday` | Halal holiday | Leisure trips, resorts, honeymoons |
| `day-trip` | Day trip / excursion | One day, no nights |

### `tourPackage`

| Field | Type | Notes |
| --- | --- | --- |
| `title`, `slug` | string, slug | required |
| `agency` | reference to `agency` | required |
| `category` | string | one of the package types; required |
| `summary` | text | shown at the top of the page |
| `destinations` | array of string | places visited, in order; matched by the "Where to" filter |
| `country` | string | destination country; also matched by "Where to" |
| `departureCity` | string | list: Karachi, Lahore, Islamabad, Rawalpindi, Peshawar, Multan, Faisalabad, Quetta, Singapore, Other |
| `days`, `nights` | number | required; a day trip is 1 day, 0 nights |
| `months`, `departureDates` | array of `YYYY-MM`, array of date | month filter and exact dates |
| `hotels` | array of `{city, name, stars, nights, distanceMeters}` | required for Umrah and Hajj; `distanceMeters` is distance to the Haram |
| `itinerary` | array of `{title, description}` | one entry per day |
| `suitableFor` | array of string | families, couples, women, seniors, solo; "families" drives the family-friendly filter |
| `currency` | PKR or USD | required |
| `priceBasis` | `per-person` or `per-group` | required |
| `prices` | array of `{label, amount}` | e.g. "Quad sharing", "Family of 4" |
| `includes` | array of string | visa, flights, transport, jeep safari, meals, guide, Ziyarat, entry tickets... |
| `notes`, `images` | text, images | |
| `status` | `pending`, `approved`, `rejected` | only `approved` shows; Studio entries default to approved, portal submissions will start as pending |
| `reviewNote` | text | shown to the agency when rejected (phase 2) |
| `isFeatured`, `isActive`, `validUntil` | boolean, boolean, date | featured sorts first; hidden when inactive or expired |

Derived in queries, not stored: `priceFrom` (lowest price) and `hotelStars` (lowest-rated hotel).

### `agency`

Profile fields (`name`, `slug`, `logo`, `city`, `country`, `about`, `services`, `email`, `whatsapp`, `website`), review fields (`contactName`, `contactPhone`, `registrationNumber`, `saudiPartner`, `applicationNotes`, `applicationStatus`, `appliedAt`, `isVerified`, `isActive`) and billing fields (`plan`, `trialEndsAt`). `email`, `contactName` and `contactPhone` are never rendered on the site. The slug `join` is reserved.

### `inquiry`

Created only by `POST /api/inquiry`. References the `tourPackage` and its `agency`, copies the package `category`, and stores the traveller's details, `source`, `status` (new, sent, contacted, booked, spam), `emailSent`, a salted IP hash for rate limiting and `createdAt`.

## Visibility rules

Enforced in every query in `src/lib/packages.ts`: a package shows only when it is published, `status` is approved, `isActive` is not false, `validUntil` has not passed, and its agency is active and verified.

## Routes

- `/packages`: listing with filters in the URL (`type`, `from`, `to`, `month`, `duration`, `currency`, `max`, `stars`, `families`), so filtered views can be shared. Type tabs show only types that have packages. Type and departure-city combinations (for example `/packages?type=umrah&from=karachi`) are landing pages with their own titles; other filters canonicalise to them.
- `/packages/[slug]`: package detail with itinerary, hotels, price options, departures, inclusions, agency card, inquiry form and WhatsApp button. JSON-LD: `BreadcrumbList` and `Product` with an `AggregateOffer`; no ratings until we have real reviews.
- `/agencies/[slug]`: agency profile with its packages.
- `/agencies/join`: agency application form.
- `/partner/badge`: embed code for the "Verified agency on The Halal Explorer" badge (`public/badges/*.svg`), linking to the agency's page. Not indexed. Send it to agencies when you approve them: each badge is a backlink.
- `/umrah` shows the three cheapest Umrah packages and links to `/packages?type=umrah`.
- Redirects (permanent): `/umrah/packages` to `/packages?type=umrah` (query strings carry over), `/umrah/packages/:slug` to `/packages/:slug`, `/umrah/agencies/:slug` to `/agencies/:slug`.

## Inquiry flow

1. The traveller fills the form on the package page: name, phone, optional email, travellers, preferred month, message, a consent checkbox and a hidden honeypot.
2. `POST /api/inquiry` validates input, rate-limits by IP hash (5 per hour), loads the package and agency with the visibility rules, creates the `inquiry` with the server-side `SANITY_API_TOKEN`, emails the agency (reply-to set to the traveller) and marks it sent.
3. The page shows a thank-you state and a WhatsApp button.

## Agency application flow

1. The agency fills `/agencies/join`: name, city, country, package types offered, licence number, Saudi partner (only when offering Umrah or Hajj), contact person, email, phone, optional WhatsApp, website, about and message, plus a confirmation checkbox and a honeypot.
2. `POST /api/agency-application` validates input, rate-limits by IP hash (3 per day), rejects a second application with the same email, and creates an `agency` with `applicationStatus: "pending"`, `isVerified: false` and `isActive: false`, so nothing shows on the site.
3. If `AGENCY_APPLICATIONS_EMAIL` is set, we get an email with the details and a link to the agency in Studio (`SANITY_STUDIO_URL`).
4. In Studio we check the licence, set `isVerified`, `isActive` and `applicationStatus: "approved"`, and tell the agency to sign in at `/partner/login` to add its packages.
5. We email the agency its page link and ask it to add the badge from `/partner/badge`.

## Environment variables

| Name | Used by | Notes |
| --- | --- | --- |
| `SANITY_API_TOKEN` | both form routes | write token, server only |
| `RESEND_API_KEY`, `INQUIRY_FROM_EMAIL` | all emails | without them, records are still saved and a warning is logged |
| `AGENCY_APPLICATIONS_EMAIL` | agency applications, portal submissions | where new applications are announced |
| `SANITY_STUDIO_URL` | agency applications | e.g. `https://thehalalexplorer.sanity.studio`, for the review link |
| `INQUIRY_HASH_SALT` | both form routes | optional salt for IP hashes |
| `PARTNER_SESSION_SECRET` | agency portal | 32+ random characters for signing sign-in links and sessions; the portal is closed without it. Changing it signs every agency out |

## Trust and legal

- Only agencies with a verified government or tourism licence are shown, and for Umrah and Hajj, a Saudi Umrah partner.
- Every package page and inquiry email carries the disclaimer: "Packages are sold by the agency, not by The Halal Explorer. Check the agency's registration and get the final price and terms in writing before you pay."
- Agency email addresses and contact details are never rendered on the site.
- `/privacy` covers sharing inquiries with agencies and agency application data; `/terms` covers packages being sold by agencies and the rules for agencies (sections 6 and 7).

## Agency portal (phase 2)

**Sign-in.** Magic links by email, no passwords and no auth provider.
- `/partner/login` sends a link to the agency's `email` through `POST /api/partner/login`. It only works for agencies with `applicationStatus: "approved"` and `isActive != false`, answers the same for unknown emails, and sends at most one link a minute (`portalLoginRequestedAt`).
- Links are HMAC-signed with `PARTNER_SESSION_SECRET`, expire after 20 minutes and work once: a link issued before `portalLastLoginAt` is refused.
- The link opens `/partner/login?token=…`; the agency presses Continue, which posts to `/api/partner/verify`. Email scanners that open links therefore don't use them up.
- The session is a signed, httpOnly cookie (`thx_partner`) valid for 30 days. Every request re-reads the agency, so switching off `isActive` or changing `applicationStatus` locks it out straight away.

**Pages** (all `noindex`, dynamic): `/partner` overview, `/partner/packages`, `/partner/packages/new`, `/partner/packages/[id]`, `/partner/inquiries`. `/partner/badge` stays public.

**Packages.** Agencies never write to a published document.
- A new package is created as `drafts.<id>` with `status: "pending"` and `submittedByAgencyAt`.
- An edit goes to the draft (created from the published version if needed). It keeps `approved` if the package was approved, otherwise it becomes `pending`; `reviewNote` is cleared. The live version doesn't change until we publish.
- Pause and resume set `isActive` on the published document and the draft, so they take effect at once.
- Photos go through `POST /api/partner/upload` (JPG, PNG or WebP, under 4 MB, up to 6 per package) to Sanity assets.
- Each submission emails `AGENCY_APPLICATIONS_EMAIL` with a Studio link.
- At most 20 pending new packages per agency.

**Our review in Studio.** Open the package from the email, check it, then either set Review status to Approved and Publish, or set Rejected with a note to the agency and Publish (or leave the draft unpublished). The agency sees the note in the portal. Packages still only show when the agency is verified.

**Inquiries.** Agencies see their latest 200 inquiries and set the status to new (`sent`), contacted, booked or spam.

## Later

- Reviews from travellers who booked (only after a confirmed booking).
- More currencies (SGD, GBP, MYR) using the same pattern as `src/lib/umrah-planner.ts`.
- A monthly lead report per agency, built from `inquiry` documents.
- Destination pages (for example Naran or Istanbul) showing matching packages.
