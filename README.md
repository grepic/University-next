# University-next

Server-rendered Next.js frontend for the **University-wordpress** and **University-drupal**
templates. One codebase reads either CMS and ships four switchable designs for
universities, colleges, schools and community colleges. Pages are rendered on the
server, so they work without JavaScript. City sites use Gov-next.

*Česky níže.*

## Designs

| `UNI_THEME` | For | Look |
|---|---|---|
| `institutional` (default) | University, college or law school | Serif headings, editorial layout, program finder and featured programs |
| `civic-clear` | Admissions and recruitment | Big search, Apply / Request info / Visit tiles, program finder, academic calendar |
| `destination` | Campus life and visits | Warm colours, events, stories and student quotes first |
| `business-hub` | Research centers and institutes | Dark header, figures, centers, news |

Open `/designs` to see all four with the same content. Every text colour is checked
against its background for WCAG AA contrast in `tests/themes.test.ts`.

## University pages

| Address | What it shows |
|---|---|
| `/` | Search, "Information for" audience menu, quick links (Apply, Request info, Visit…), program finder, figures, programs, news, events |
| `/degrees` | Program finder: keyword, level, format, area or college (`?q=&level=&format=&area=`), plain GET form |
| `/degrees/<slug>` | Program page with Apply, Request information, Plan a visit and the catalog link |
| `/courses`, `/centers` | Course catalog; centers and clinics |
| `/academic-calendar` | Upcoming term dates, registration, breaks, exams, commencement |
| `/disclosures` | Required disclosures; a page with `[uni_disclosures]` (e.g. `/consumer-information`) shows the grouped hub |
| `/for/<audience>` | Everything tagged for future students, transfer, graduate, adult learners, military, international, current students, parents, alumni, faculty and staff, visitors |
| `/experts` | Faculty available to talk to the media |
| `/request-information` | Request-information form from the CMS (sent on to Slate, Salesforce or HubSpot by uni-crm) |
| `/request-status` | Check a request by its reference number |
| `/map`, `/llms.txt`, `/search` | Map of places, guide for AI search tools, site search |

Page text may hold the shared codes `[uni_program_finder]`, `[uni_experts]`, `[uni_disclosures]`
and `[uni_audience_nav]`; WordPress and Drupal replace them on their side, and this frontend
replaces them for demo files.

Also from the shared base: news, events with .ics, student services, offices, faculty and staff,
documents, board meetings, boards and committees, purchasing and bids, jobs, FAQ, venues to rent,
continuing education, giving and sponsors, media and oral histories, history timeline, student
quotes with consent, forms with file uploads, email updates, Spanish (`/es/…`), Translate button,
GA4 after consent, redirects from the old site.

## Content sources

| `UNI_SOURCE` | Reads |
|---|---|
| `demo` (default) | Bundled fictional university (`demo/northfield-university.json`), no CMS needed; `UNI_DEMO_FILE` points to another demo file |
| `wordpress` | `wp-json/wp/v2/<type>` (meta `uni_<key>`), `wp-json/uni/v1/…` |
| `drupal` | JSON:API `jsonapi/node/<type>` (fields `field_<type>_<key>`), `api/uni/…` |

On Drupal, apply the `uni_headless` recipe (`drush recipe ../recipes/uni_headless`:
core JSON:API, read-only).

## Run

```bash
cp .env.example .env.local
npm install
npm run dev
```

`npm test` runs the unit tests, `npm run build` the production build. CI builds the demo site
and checks that every page answers. Proposal documents: `docs/ACCESSIBILITY.md`,
`docs/SECURITY.md`, `docs/PERFORMANCE.md`.

---

## Česky

Next.js frontend pro šablony University-wordpress a University-drupal. Úvodní stránka pro
univerzitu (vyhledávání, menu podle publika, Apply / Request info / Visit, vyhledávač programů,
čísla, programy, novinky, akce), vyhledávač programů na `/degrees`, akademický kalendář,
povinná zveřejnění, stránky pro jednotlivá publika `/for/…`, „Find an expert“, formulář
Request information a stav žádosti. Čtyři designy (`UNI_THEME`), obsah z WordPressu,
Drupalu nebo ukázkového souboru (`UNI_SOURCE`, `UNI_DEMO_FILE`).
