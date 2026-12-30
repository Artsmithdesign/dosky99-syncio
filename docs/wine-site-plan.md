# Wine Brand Website: Motion-Led Exploration & Plan

> Status: **Draft v0.3**. This is a direction and tooling plan. The inspiration videos have been reviewed (section 10).
> Brand review done (section 11): proposed changes await approval.

---

## 1. Goals

1. A website where **motion is the main feature**, built around a responsive, interactive wine bottle.
2. Every motion decision should fit the client's brand and **ideal customer profile (ICP)**.
3. It must stay fast, accessible (`prefers-reduced-motion`) and work well on mobile. Many wine purchases start on a phone.

## 2. Client inputs needed [NEEDS MOCKUP]

| Input | Why it matters for motion |
|---|---|
| Brand name, wordmark, label artwork | Bottle label texture, logo reveal |
| Palette and typefaces | Colour of the "pour", background gradients, type animation style |
| Wine range (varietals, vintages, tasting notes, prices) | Bottle-swap carousel, tasting-note sections |
| Story (estate, region, winemaker, founding year) | Scroll-told narrative chapters |
| ICP (age, price point, buying channel, occasion) | How bold or how restrained the motion should be |
| Calls to action (shop, club, visit, trade) | Where the bottle animation ends up |
| Legal (age gate, shipping regions) | Required age-gate step before entry |

## 3. Matching motion to the ICP: three directions

Choose one direction, or blend two, once the mockup confirms who the customer is.

### A. "Heritage Cellar": luxury and restrained
*For an older, affluent, collector or gift-buying ICP. Pairs with premium estates and Old World styles.*
- Dark, candle-lit palette. Slow, weighty easing (`power3.inOut`, 1.2–1.8s).
- The bottle rotates slowly with the scroll under a moving key light (WebGL glass with real refraction).
- Serif type that reveals line by line (SplitText masks). Cellar-door and vintage chapters are pinned as you scroll.
- Micro-interactions: the cork eases out on the "Shop" hover, and the cursor carries a soft candle-glow light.

### B. "Sunlit Vineyard": lifestyle and warm
*For a 28–45 ICP who buys DTC and joins the wine club. Pairs with rosé, natural wine and New World styles.*
- Light, sun-washed palette and parallax vineyard layers.
- The bottle tilts as you scroll, and the wine "pours" into a glass that fills with the brand colour.
- Tasting notes float in as illustrated fruit and botanicals (SVG morph or Lottie).
- Bouncier easing, and the "Join the club" CTA shows a confetti-of-grapes moment.

### C. "Bold Pop": playful and editorial
*For a 21–35, social-first ICP that buys on impulse. Pairs with canned or label-forward brands.*
- Bright flat colours and oversized kinetic type (marquee scroll).
- Bottles swap with a spring-physics flip. Labels peel and shift colour per varietal.
- A cursor-reactive bottle wobbles toward the pointer (spring and inertia), and the page is built for sharing.

## 4. Hero feature: the responsive wine bottle

A tiered build, so every device gets the best version it can handle:

| Tier | Technique | When it's used |
|---|---|---|
| **1. WebGL 3D** | `three` + `@react-three/fiber` + `@react-three/drei` with a GLB bottle model, `MeshTransmissionMaterial` glass, an HDRI environment and an animated liquid fill (shader) | Desktop and capable mobile devices |
| **2. Image sequence** | 60–120 pre-rendered frames (from Blender, or a Canva/AI render) drawn to `<canvas>` and scrubbed with ScrollTrigger, the Apple-product-page technique | Low-power devices, or if the 3D model isn't approved |
| **3. Static and CSS** | A layered PNG bottle with a CSS transform and tilt | `prefers-reduced-motion`, no-JS fallback |

**Scroll choreography for the hero (draft):**
1. **0–15%:** The bottle rises out of darkness or mist, and the wordmark resolves (SplitText).
2. **15–40%:** The bottle rotates 180° to show the back label, and the story chapter is pinned.
3. **40–65%:** It tilts and pours, and the liquid fills a glass. The colour bleeds into the page background.
4. **65–85%:** The varietal swap: the bottle morphs between wines in the range as their tasting notes stagger in.
5. **85–100%:** The bottle settles into a product card, which becomes the **Shop / Join the Club** CTA.

**Responsive behaviour:** `gsap.matchMedia()` sets separate choreography for desktop, tablet and mobile. Mobile uses shorter pins, no horizontal pinning, and device tilt (gyroscope) instead of the cursor.

## 5. Recommended stack

| Need | Tool | Notes |
|---|---|---|
| App shell | **React 18 + Vite** (already in this repo) | Move to Next.js or Astro later if SEO and commerce need SSR |
| Scroll choreography | **GSAP + ScrollTrigger** (`gsap`, `@gsap/react` `useGSAP`) | Pinning, scrub and timelines. GSAP is now free, including its plugins (SplitText, MorphSVG, ScrollSmoother) |
| Component and UI motion | **Motion** (formerly Framer Motion), `motion/react` | Hover, layout and presence animations, menus, the age gate, the cart drawer |
| Smooth scrolling | **Lenis** (or GSAP ScrollSmoother) | Inertial scroll that keeps ScrollTrigger in sync |
| 3D bottle | **three / @react-three/fiber / @react-three/drei** | GLB model, glass transmission material, environment lighting |
| Illustrations | **Lottie** (`lottie-web` / dotLottie) or SVG + MorphSVG | Fruit and botanical tasting-note animations |
| Commerce (later) | Shopify Storefront API, WooCommerce or Wix headless | Depends on the client's existing stack |

**Rule of thumb:** GSAP owns anything driven by scroll or sequenced on a timeline. Motion owns component state (hover, mount and unmount, layout). Don't let both animate the same element.

## 6. Capabilities added to Claude for this project

| Added | What it covers | How |
|---|---|---|
| **Official GSAP agent skills** (8): core, timeline, scrolltrigger, plugins, react, performance, utils, frameworks | Correct ScrollTrigger, `useGSAP` cleanup, matchMedia, and performance rules | `npx skills add https://github.com/greensock/gsap-skills` (installed for this session; re-run the command in new sessions) |
| **Context7 docs** for Motion (`/websites/motion_dev`) and R3F (`/pmndrs/react-three-fiber`) | Current, version-correct API usage | Already connected |
| Already available: `design-taste-frontend`, `figma-implement-motion`, `figma-use-motion`, `figma-3d-transforms` | Anti-generic design taste, Figma motion handoff | Installed skills |
| Already available: Canva, Unsplash and Figma connectors | Label mockups, mood boards, vineyard photography, design handoff | MCP connectors |
| Optional: Motion Primitives (`/ibelick/motion-primitives`) | A ready-made animated text and component kit built on Motion | Copy-in components |
| Optional: Blender (local) | Render the bottle GLB and the image sequence | Needs your machine, or a model supplied by the client or a 3D artist |

## 7. Site map (draft)

1. **Age gate**, with an animated cork-pop entrance
2. **Hero**: the bottle scroll story (section 4)
3. **Our story / estate**: pinned chapters, parallax landscape, timeline
4. **The wines**: varietal swap, tasting notes, food pairings
5. **Wine club / membership**: the benefits sequence and sign-up
6. **Visit / events**: map and booking
7. **Shop**: product grid with a Motion layout transition into the product detail page
8. **Footer**: newsletter and socials

## 8. Phases

| Phase | Output |
|---|---|
| 0. Discovery | Confirm the brand data from the mockup, the ICP, and which direction (A/B/C) to take. Review the inspiration videos |
| 1. Motion prototype | Hero bottle in **Tier 2 (image sequence)** plus scroll choreography, as a fast proof of feel |
| 2. 3D upgrade | Tier 1 WebGL bottle with a glass material and liquid shader, with performance budgets checked on a mid-range phone |
| 3. Full site build | Remaining sections, age gate, responsive matchMedia choreography, reduced-motion paths |
| 4. Commerce and polish | Store integration, SEO, Lighthouse (aim for LCP under 2.5s), accessibility review |

## 9. Performance and accessibility guardrails

- Animate only `transform` and `opacity` on the DOM. Lazy-load the 3D canvas after LCP.
- Keep the GLB under 1.5 MB (Draco/Meshopt compression) and image-sequence frames in WebP/AVIF under 40 KB each.
- Use `gsap.matchMedia()` to serve a full reduced-motion alternative, not just a disabled one.
- Pause the WebGL render loop when it's offscreen (`frameloop="demand"`).

## 10. Inspiration references (watched: frames only, no audio)

| # | Reference | What moves | Borrow |
|---|---|---|---|
| 1 | Dark, cinematic estate site ("Scarlet Oak / Sunset Blush / Ruby Reverie") | A bottle sits centred on a pedestal. A huge letter-spaced serif varietal name sits **behind** it. An arched "window" shows the vineyard or cellar, and the whole background crossfades for each wine. The bottle tips into a pour. A detail card fades in. The **arch expands into a full panel** as a portal transition to the next chapter | Arch-portal mask (`clip-path` + ScrollTrigger), per-wine background swap, bottle tilt/pour, letter-spaced title behind the product |
| 2 | Light editorial shop ("Just relax, and go with the flow") | A circular **colour wipe** grows from the "Next" button and recolours the whole page to match the next wine (cream → claret → rosé). A horizontal bottle carousel slides in step | A radial `clip-path` theme wipe keyed to each wine's colour. Works on mobile too |
| 3 | Coffee brand (not wine) | Floating, blurred, depth-of-field beans move in parallax. The product drops in. Giant ghosted background type. Product swaps | Floating **ingredient props** (grapes, leaves, cork, oak chips) at 3 depth layers with blur |
| 4 | Franciacorta sparkling (Italian editorial) | Cream paper texture and high-contrast serif. **One bottle travels across sections** as you scroll: tilted left, then right, then upright. The tasting-notes section has a botanical sprig (colour, appearance, aroma, taste). Process cards cover harvest → ageing. A three-bottle line-up. Giant vertical ghost type | The **scroll-travelling bottle** (a GSAP Flip or shared timeline between pinned sections), the tasting-note layout and the method timeline |
| 5 | Wine-tours studio ("WINE" hero) | Oversized display type with a bottle cut out over it, rounded image stickers, horizontal galleries, booking cards, warm yellow circular CTAs. (Its last frames are an unrelated ad and were ignored) | Type-and-bottle layering for the hero. The booking and experience cards suit a club or visits section |

**What the references have in common:** they're product-centred, with **one hero bottle that stays on stage**. Large serif type sits behind the product. The backgrounds change colour and scene for each wine, while the bottle provides continuity. Transitions are masks and wipes, not cuts, and the pacing is slow and premium.
They point most strongly to **Direction A (Heritage Cellar)**, styled like the editorial #4. #2's colour wipe can serve as the varietal-switch mechanic.

**Recommended blended direction, "Cellar Editorial":**
- Hero (#1 + #5): the bottle on a plinth, with an oversized, spaced serif wine name behind it and a vineyard seen through an arch.
- Scroll (#4): the same bottle travels and rotates through Story → Tasting Notes → Method, in a pinned timeline.
- Varietal switch (#2 + #1): a radial colour wipe recolours the page and swaps the arch scene. The bottle crossfades its label.
- Depth (#3): floating grapes and leaves in parallax around the bottle, kept sparse.
- Club and Visits (#5): image stickers and experience/booking cards.

## 11. Brand review: proposed changes (APPROVED 2026-12-20)

Sources: the *Mahogany Chappelle* design system (brand book, market research, both label identities, tokens) and the
*Mahogany Chappelle website mockup* canvas (landing page "Cellar & Gold", age gate, phone, members, sitemap).

**Cellar Editorial still fits.** The mockup already uses arches, oversized serif type, ghost outline words, a varietal
carousel and slow luxury easing. The changes below adapt it to this brand.

| # | Change | Why (source) |
|---|---|---|
| 1 | **Velvet-black ground, not cream.** Theme `mc` (#120D0E, crown gold #C6A15B) is the stage. Ivory and parchment only for the story and Mansfield chapters | Brand book: "`mc` (Velvet) is the default for web and social"; the mockup is built that way |
| 2 | **The bottle lives inside the mockup's existing hero, not a new one.** It rises in the "Better [arch] with time." arch, then carries the varietal switch in *The Collection* | Keeps the approved layout and copy. Only the motion layer changes |
| 3 | **Two bottles, two worlds.** A black-label Mahogany Chappelle bottle (flint glass for the whites and rosé) switches with a radial wipe in each **varietal accent** (`var-*` tokens). Mansfield Cellars gets its **own** handoff: a cream-label bottle on antique-green glass, with parchment, Cinzel type and a smoke-curl transition | Two-label architecture. "The crown is hers, the barrel is his" |
| 4 | **Flat, engraved look; no glossy 3D gold.** The bottle is real 3D glass, but the labels are flat print with a subtle foil sheen. No chrome, no bloom, no gem gradients. Props are flat line-art grapes and leaves (1.5px stroke), not blurred photo-real fruit | Brand book: "no gradients, glossy gems or 3-D gold. This is the main fix for the AI look she wants to lose" |
| 5 | **The prototype is a concept, not a final bottle.** It uses the existing concept labels (Crowned Monogram + Her Vineyard) on a generic bottle shape, labelled "concept", until she picks a logo direction and a producer | Canvas note: "No bottle mockups until she picks a logo direction"; bottle and label sizes come from the producer |
| 6 | **Motion pacing: "confident host".** Celebratory but restrained. A pour and a toast in place of confetti, the three-dot divider as a loader, and one script moment per view | Voice: warm, assured, celebratory; persona: women 30–60 |
| 7 | **Stage 1 scope.** The bottle story ends on *Become a founding member* (no cart). Commerce moves to Phase 2 | Stage 1 = landing page, age gate, signup and inquiry forms; direct-to-consumer shipping licensing is still open |

## 12. Frameworks applied: design-taste + Karpathy guidelines

**Design read:** a premium-consumer landing page for accomplished women aged 30–60, with a regal, celebratory "confident host" language, built on native CSS, GSAP ScrollTrigger and one WebGL bottle. It's an aesthetic family (luxury editorial), not a packaged design system.
**Dials:** `DESIGN_VARIANCE 7` · `MOTION_INTENSITY 6` · `VISUAL_DENSITY 3` (the premium-consumer preset).

### Where the brand overrides the taste defaults (documented, deliberate)
- **Serif display (Cormorant Garamond, Cinzel):** the brand book names these fonts, so the serif rule's override applies.
- **Black, gold and parchment palette:** named in the brand tokens, so the premium-palette override applies. The one beige-family ground (Mansfield parchment) is the brand's own.
- **Dark-only:** the brand sets `mc` Velvet as the web default. There is no light mode, by brand decision.

### Changes these frameworks call for in the client mockup (to raise with the designer)
| Rule | What the mockup does now | Proposed fix |
|---|---|---|
| Page theme lock (one deliberate switch max) | Dark → ivory story → dark → parchment Mansfield → dark → ivory tastings | Keep **one** switch, for Mansfield (his world), using a strong smoke transition. Story and Tastings move to the dark `surface-raised` ground |
| No duplicate CTA intent | "Join the circle", the "Join the founding circle" ring, "Become a founding member", "Reserve the first reds" and "Reserve my founding spot" | One label for the join intent everywhere (e.g. *Join the circle*); the form's submit can stay as is |
| Hero subtext ≤ 20 words; ≤ 4 text elements | A lead line plus a ~30-word paragraph, and an eyebrow, the ring and two CTAs | One ≤ 20-word line, one primary CTA plus the ring |
| Eyebrows ≤ 1 per 3 sections | 7 eyebrows across 9 sections | Keep the hero, Membership and Journeys eyebrows and drop the rest |
| Zero em/en dashes | "Days 1–3", "Dec 2–11", "4–6", "7–10" | Hyphens |
| Shape lock | Circle prev/next buttons; the brand reserves round for seals, avatars and capsule tops | Square 2px buttons, or document circles as a deliberate rule |
| Original copy | "Go with the flow." echoes a reference site's headline | New line in the brand voice |
| Middle-dot rationing | Several "a · b · c" strips | The brand's three-dot divider stays as its motif. Other dot strips become line breaks |

### Build rules adopted
- GSAP/ScrollTrigger and Three.js live in isolated components, never in the same component tree as Motion. Motion is only for UI state (menu, age gate, forms).
- No `window` scroll listeners. Animate only `transform` and `opacity`. Every motion has a reduced-motion version. Self-host the fonts (no Google `<link>` in production). Use `min-h-[100dvh]`, not `h-screen`.
- **No hand-drawn decorative SVGs.** The line-art grapes, leaves and smoke curl move to the **asset list** for the illustrator. (This replaces my earlier offer to draw them.)
- Every animation has a one-sentence reason (storytelling, state change or feedback), or it's cut.

### Simpler prototype (Karpathy: minimum that answers the question)
The prototype only has to answer one question: **does a bottle-led hero feel right for this brand?**
1. One bottle (Rosé concept label) on a code-modelled bottle shape rises into the hero arch → *check:* 60fps on a mid-range phone profile, LCP < 2.5s.
2. A scroll-driven turn of the bottle to its back label, then a varietal switch with an accent-colour wipe → *check:* each of the 5 labels shows its own `var-*` colour, and a reduced-motion version renders the static end state.
3. Nothing else: no Mansfield scene, no image-sequence fallback, no site sections. Those wait until the client reacts to steps 1–2.

## 13. Impeccable setup and new facts (2026-12-20)

- The **impeccable** skill is installed in `.claude/skills/impeccable`, with its design-check hooks in `.claude/settings.json`. `PRODUCT.md` holds the product truth it reads.
- **Stage 1's main goal is wine pre-order interest,** not membership. The mockup leads with *Join the circle*, so the hero CTA and the end state of the bottle story should become **pre-order interest** (e.g. "Reserve the first bottles"), with membership second. *Proposed; needs approval with section 11.*
- **The site will be built in WordPress.** The bottle prototype will be plain HTML, JS and GSAP (+ three.js), with no React, so it can be enqueued in a custom theme or block without rewriting. The Vite scaffold just serves it during prototyping.

## 14. WordPress architecture (proposed, 2026-12-20)

**Who edits.** Art Smith Design does most of the editing. The client must be able to update vital info herself as the business grows: wines, prices, release dates, the pre-order and membership status, tour dates and contact details.

**Research summary.** There's no maintained plugin that gives first-class React support in both the block editor and Elementor.
- The shortcode embedders ([Embed React Build](https://bo.wordpress.org/plugins/embed-react-build/), [Embed React app](https://it.wordpress.org/plugins/embed-react-application/)) only show the app as an opaque box with no editable settings, and are either untested on recent WordPress or have unconfirmed block support.
- **Block editor:** React is native for editing. For what visitors see, WordPress points to its Preact-based [Interactivity API](https://developer.wordpress.org/block-editor/reference-guides/interactivity-api/iapi-faq/).
- **Elementor:** widgets are written in PHP; the usual pattern is for `render()` to output a container that a script mounts into ([docs](https://developers.elementor.com/docs/widgets/widget-rendering)).

**Decision (proposed):** a custom plugin, `mc-motion`, built around a single **self-contained motion bundle**.

1. **Motion bundle** (plain JS: GSAP + ScrollTrigger, three.js for the bottle). It exposes one function, `mount(el, options)`, and `unmount()`. It works without React, honours reduced motion, and lazy-loads three.js after the page's main content has loaded.
2. **Thin wrappers** that all mount the same bundle (the Elementor one is dropped; see Decided):
   - a block (`block.json`, with a React editor UI and a script for the live page);
   - an Elementor widget (PHP controls; `render()` outputs the container; the mount runs when Elementor's frontend starts, `elementor/frontend/init`);
   - a shortcode, as a fallback for anything else.
3. **Content lives in structured fields, not in the layout.** A *Wines* custom post type holds the vital info the client edits as a simple form, with no layout or motion to break:
   - name and label (Mahogany Chappelle or Mansfield Cellars);
   - varietal accent colour, chosen from the brand `var-*` tokens only;
   - label image and tasting line;
   - release status (coming / pre-order open / available) and the pre-order link.

   A small *Site details* options page holds the tour dates, contact and social links. The bottle and the collection read from these, so new wines appear without design work.
4. **Locked design, editable content.** Motion, layout and brand tokens live in the theme and plugin, under Art Smith Design's control. The client's role can edit the Wines entries, Site details and page text only.

**Decided (2026-12-20):**
- **The block editor, not Elementor.** Elementor would only win if non-technical people were building layouts freely, and here the editor builds the pages and the client edits content. The block editor is the better fit:
  - lighter pages, which matter for a page with heavy motion and the speed budget;
  - the brand tokens map one to one into `theme.json`, so the colour and font pickers offer **only** brand colours and fonts;
  - core block locking and locked patterns enforce "locked design, editable content";
  - no extra plugin licence. The `mc-motion` plugin therefore drops its Elementor wrapper (block + shortcode only).
- **A block theme** (`theme.json` holds the tokens; templates and patterns hold the layout).
- **WordPress's built-in custom fields, with ACF as a fallback.** Wines fields are registered with `register_post_meta` (`show_in_rest: true`, keys with no leading underscore) and shown on the page through the **Block Bindings API**: core Heading, Paragraph, Image and Button blocks bind to the meta values ([Block Bindings docs](https://developer.wordpress.org/block-editor/reference-guides/block-api/block-bindings/), [6.7 editor improvements](https://make.wordpress.org/core/2024/10/21/block-bindings-improvements-to-the-editor-experience-in-6-7/)).
  - **What core doesn't give us:** a friendly form. The default Custom Fields box is a raw key/value list, and bindings are strings only (as of 6.9). So we build one small **"Wine details" sidebar panel** for the editor, with:
    - a dropdown of the brand `var-*` accent colours;
    - a media picker for the label image;
    - a release-status dropdown;
    - a pre-order link field.
  - **Switch to ACF if:**
    - the client needs repeating groups (for example a day-by-day tour itinerary);
    - relationships between posts (for example wine ↔ journey);
    - or the custom panel takes more work than an ACF field group would.

**Still open:** hosting.

**Rejected:**
- Shortcode-embed plugins: no editable settings and stale maintenance.
- Headless WordPress with a React front end: Elementor and themes stop applying, the client loses visual editing and hosting gets more complex.

## 15. Bottle prototype v1 (built 2026-12-20)

Run `npm start`, open `/bottle.html` (add `?fps` for a frame counter). Code: `bottle.html`, `src/bottle/` (`mount.js` = `mount(el, options)` returning `unmount()`, `scene.js` = three.js bottle loaded lazily after first paint), assets in `public/mc/`.

- Step 1: rosé bottle rises into the hero arch (one authored load moment, expo ease-out), then travels into the collection arch on scroll, turning once; the label swaps while it faces away.
- Step 2: pinned collection, one turn per varietal, accent wipe across the arch, snaps to each wine. Nav buttons jump to a wine.
- Reduced motion: no pin, no scroll-linked movement; buttons switch instantly. No WebGL: label artwork shown in the arch.
- Markup is server-rendered and only enhanced, so the same JS mounts on WordPress block output.
- Verified in headless Chromium (desktop 1440x900, iPhone 13, reduced motion, WebGL disabled): no console errors; nav, text and bottle stay in sync at every stop. Renders only when the pose changes (0 renders/s at rest).
- Not yet verified: 60fps and LCP < 2.5s on a real mid-range phone (headless CPU rendering is not representative).
- Placeholders until assets arrive: generic Bordeaux bottle shape for every varietal, glass tints, black capsule, no back label.

## 16. Phasing: interest + CRM now, commerce later (decided 2026-12-20)

**Facts from the user:** Phase 1 is for advertising the brand and registering interest. She works with partner wineries, and at least at the start they handle distribution and shipping to customers. E-commerce moves to Phase 2. A CRM stays in Phase 1, for interest sign-ups and for partner/supplier registrations.

### Phase 1 (ship first, WordPress)
- Brand + motion site (bottle prototype, collection, founder, journeys, Mansfield).
- **Two forms, no payments:**
  - Register interest (consumers): name, email, favourite wine (optional), 21+ confirmation, marketing consent.
  - Partner registration: wineries, suppliers, venues/retailers, collaborators. Company, contact, type, message.
- **CRM inside WordPress (proposed: FluentCRM free + Fluent Forms):** contacts, unlimited tags/lists, custom fields, basic email campaigns, self-hosted so the data stays on her site. Tags: `interest`, `interest:<wine>`, `partner:winery`, `partner:supplier`, `partner:venue`, plus a partner status field (new / talking / active / declined). Email sequences are a Pro feature; not needed for Phase 1.
- **Owner portal (ours, small):** branded dashboard for her role with tiles: Edit a wine, Site details, Interest list, Partner applications, Send an update. All other admin menus hidden for her.
- Wines release status for Phase 1: `coming` / `register interest`. No price or stock fields.
- Alternative CRM if she later wants a separate app and sales pipeline: HubSpot free CRM + its WordPress plugin. Not proposed now (second login, data off-site).

### Phase 2 (after Phase 1 ships): commerce
Because partner wineries ship, the seller of record is most likely the winery, not her. That re-ranks the options in this order:
1. **2a. Partner-hosted checkout:** "Buy" on each wine links to or embeds the partner winery's own store/club (whatever DTC platform it uses). The winery handles licences, age checks, shipping, tax. We add a buy link field to Wines. Lowest effort.
2. **2b. Her own DTC platform (Commerce7 + ShipCompliant)** only if she later holds her own licences. The comparison table from the earlier draft still applies then.
3. WooCommerce or a fully custom store: not recommended for alcohol.

**Check before 2a:** how money and branding flow between her and the winery (who sells, who is paid, revenue share). Licensees generally cannot share profits with unlicensed parties, so her alcohol attorney should approve the arrangement.

### Copy (approved 2026-12-21)
Interest-list CTA, no purchase language: hero button "Join the first pour"; sign-up section heading "The first pour is worth the wait." (echoes Better With Time); form button "Save my place". Alternatives kept on file: "Save me a seat at the table", "Be the first to taste". FluentCRM approved as the Phase 1 CRM.

## 17. Sign-up flow (designed 2026-12-28, in the demo)

Section "The first pour is worth the wait." beside the Her Vineyard illustration. Two paths in one panel; one card shows at a time, focus moves to each step's heading, errors are written under the field.

**Guest path (3 short steps)**
1. Your place: email (required), "I am 21 or older." (required).
2. Your pour: which wines are you waiting for? Chips, any number, may skip: Brut Sparkling, Chardonnay, Rosé, Moscato, Dessert Wine, Mansfield Cellars reds.
3. A little about you: first name (optional); "What else should we save you a seat for?" Founding membership / The South Africa wine journey, December 2027 / Tastings and events; marketing consent (required).
4. Done: "Your place is saved, {name}." and "We will write the day the {wines} are ready."

**Partner path (1 step):** "Grow with us" for wineries, suppliers, venues and collaborators: type, company, name, email (required), message (optional). Done: "Thank you, {name}. Your introduction for {company} is with us."

**FluentCRM mapping** (`toCrm()` in `src/bottle/signup.js`):
- Guest: list `first-pour`; tags `interest`, `interest:<wine>` per pick, plus `founding-membership`, `south-africa-2027`, `tastings`; fields `age_confirmed`, `marketing_consent`.
- Partner: list `partners`; tags `partner`, `partner:<type>`; fields `partner_status = new`, `message`.
- WordPress build: double opt-in email from FluentCRM, then a welcome letter. No payments.

## 18. Assets received 2026-12-28

- Bordeaux bottle reference (photo): 3D bottle profile and capsule now measured from it; all glass is near-black like the reference, with a faint wine tint.
- Client's earlier AI label mockups: shape reference only, not used as labels.
- Her Vineyard flat illustration: `public/mc/her-vineyard.webp` (gold on transparent), used in the sign-up section.
- Mansfield label: `public/mc/labels/mansfield.jpg`, cropped flat from the bottle photo, for the Mansfield handoff section (not built yet).
- Logo deck reviewed: the Crest is recommended; the horizontal lockup (recoloured gold for the dark header) is now in the site header: `public/mc/logo-horizontal-gold.svg`.
- Prompts for the remaining generated assets: `docs/asset-prompts.md`.
- Demo hosted as a claude.ai artifact (private to the owner until shared).

## 19. One bottle, one label (decided 2026-12-28)

The client has no signature wines yet, so every wine uses the same bottle and the same label design. Our concept label is drawn in code (`src/bottle/label.js`): black ground, double gold frame, the crest, a short rule in the wine's accent colour, the wine's name in tracked capitals and "FIRST RELEASE". Wines differ only in name, accent colour and the faint tint of the glass. A wine added in WordPress gets its label automatically from its name and accent fields, with no artwork file. The per-wine PNG labels were removed.

## 20. Generated assets placed (2026-12-28)

- Tasting room, portrait (`src/bottle/img/room-tall.webp`): inside the hero and collection arches. The bottle stands on the table; each wine's colour washes the room from the table up, so the candles stay visible at the edges.
- Tasting room, wide (`src/bottle/img/room-wide.webp`): full-width, kept dim behind the sign-up.
- Grape line art (`public/mc/grapes.webp`, gold on transparent): two props, lower left of the hero and upper right of the sign-up. They drift slower than the page while scrolling (none with reduced motion).
- Still wanted from the same set: a single vine leaf, a tendril and the smoke wisps (prompts in `docs/asset-prompts.md`), so the props aren't all the same cluster.

## 21. Motion round 2 (approved 2026-12-29)

Built:
- **Idle life:** about 6 degrees of slow sway, and a key-light sweep across the glass every 8 s. Off with reduced motion; no drawing when the bottle is off screen or the tab is hidden. On touch devices, idle-only frames are drawn at half rate (about 30 a second).
- **Opening, once per tab session:**
  - the arch's gold outline draws itself (1.1 s);
  - the room brightens with two candle-like dips;
  - the headline rises;
  - the eyebrow, line and button follow, all in by about 1.4 s.

  Any scroll, key or tap finishes it at once. A 4 s CSS safety net keeps content from staying hidden if the script fails.
- **Label glint:** a soft diagonal sweep across the label once each new wine has turned to face the viewer (0.9 s).
- **Sign-up:**
  - a three-part gold progress line across the guest steps (hidden on the partner form);
  - a bordeaux wax seal with the crest monogram that drops in and settles on "Your place is saved".
- **Resolution:**
  - touch devices start at 1.5x, desktops at 2x;
  - if the median frame time passes 22 ms (under about 45 fps), the resolution steps down 0.25 at a time, to 1x at the lowest.
  - The target audience uses current mid-to-upper phones; this is a safety net, not a downgrade. Three taps on the concept tag show the frame-rate readout on a real phone.
- **Desktop hero rebuilt** as one left-to-right reading line: eyebrow "First release · Autumn 2027" (a demo date), the headline in two lines, the supporting line, then the button. The arch stands on the right as the stage. The phone layout is unchanged (approved as is).
- **Favicon and touch icon** cut from the crest monogram (`public/mc/favicon.svg`, `apple-touch-icon.png`).

Not done:
- **Shorter collection on phones:** the user was unsure it helps, so it's left as is.
- **Smoke and leaf props:** waiting for that art. The smoke fits the Mansfield section best, so it comes with the expansion.

## 22. From the 2026-12-07 meeting summary (Chudney Gadson and Gabriel Johnson)

Recorded from the Tactiq summary the user supplied:
- Brand is wine and travel. Core systems should be live by 2027-03-01.
- Channels:
  - business email;
  - a separate phone/WhatsApp;
  - Instagram first, Facebook fine, TikTok and LinkedIn later;
  - forms with autoresponders and a lightweight CRM.
- Membership (later phase):
  - recurring shipments at a discount;
  - pre-orders;
  - a member portal or tab on the site.
- Wine tours and education. The example tour is 2027-12-02 to 2027-12-11.
- Mansfield Cellars is named for her grandfather, Mansfield Sellers, the town bootlegger. It is the vintage, robust red line; Mahogany Chappelle is the luxury and celebratory line (Chardonnay, rosé, Moscato, dessert).
- Positioning: Black-owned, woman-centred, family legacy, refinement over time. Preference for Black winemakers, ideally in Africa or South Africa.
- The motif of sisterlocks as vineyard rows (growth) is already in the Her Vineyard illustration.
- Open: membership details (billing, fulfilment, name), and the winemaker and distribution choice (she is still interviewing winemakers).
- No photos of Chudney, Mansfield vector logo or new favicon art will be supplied. The site works without them: typographic and illustrated treatments instead.

## 23. Expansion built (2026-12-29)

Approved by the user ("Yes, build the expansion, South Africa is right"). The prototype now covers the client's requirements from the meeting summary (§22):

| Section | What it does | Placeholder / to confirm |
|---|---|---|
| Navigation | Fixed header, solid band once scrolled; links to every section plus "Join the first pour". Under 1100px a full-screen menu (Esc closes, link closes). | — |
| Our story (`#story`) | Her Vineyard illustration unveils from the bottom; copy on the Chappelle name, three generations, the vines-in-her-hair motif, the search for Black winemakers in South Africa. | **Copy is a draft for Chudney's approval.** |
| Mansfield Cellars (`#mansfield`) | Page turns to parchment (#EEE3CB / #1B1713 / #5C3D24 / #9C7A42), Cinzel + IM Fell English wordmark. The 3D bottle makes a third stop: a half turn into an oak-lit arch wearing a code-drawn cream Mansfield label (label.js, style "mansfield"), with a glint. A brass smoke wisp draws itself on scroll. CTA pre-ticks the Merlot. | Woodcut porch art not used (no vector); the bootlegger line needs her OK. |
| Founding membership (`#membership`) | Three numbered benefits: member pricing on scheduled shipments, first to pre-order, members' area after launch. CTA pre-ticks "Founding membership". | Name, pricing and schedule unknown; marked "being finalised". |
| Wine journeys (`#journeys`) | South Africa, 2–11 December 2027. A gold line runs across ten day-dots on scroll. Wine education column. CTAs pre-tick the journey or tastings. | Itinerary detail. |
| Sign-up | Links elsewhere pre-tick a choice and show "Noted: …" on step 1. List of what joining gets you replaces the illustration (now in Our story). Mansfield option renamed "Mansfield Cellars Merlot". | — |
| Footer | Section links, email / WhatsApp / Instagram / Facebook, privacy and terms, 21+ line. | **All contact links and legal pages are placeholders.** |
| 21+ check | Modal on first visit (localStorage `mc-age-ok`); Esc can't dismiss; "Not yet" shows a kind message and stays. The opening and the bottle's rise wait for "Yes". | Legal review of wording with the privacy policy. |

Motion stays restrained: one reveal style for text, one for the illustration, and two scrubbed moments (smoke, journey line). Reduced motion shows everything at once, with no smoke draw and no turn.

Tested (headless Chromium, desktop 1440×900 and Pixel 7, plus reduced motion): no console errors, no sideways scroll, gate shown once and remembered, phone menu opens/closes and jumps, prefill to done ("…the Mansfield Cellars Merlot is ready."), header band holds to the footer. Desktop timing in the software renderer is slower than a real GPU; real phones are still to be checked with the triple-tap readout.

New modules: `src/bottle/gate.js`, `src/bottle/sections.js`. For the WordPress build these become blocks (Story, Sub-label, Membership, Journey, Footer) and the age gate a small plugin setting.

## 24. Round 3: Mansfield logo, membership earlier, depth, alignment (2026-12-29)

- **Mansfield Cellars logo (client art received).** The 3D bottle's Mansfield label is now drawn after the client's label: double black frame on parchment, arched MANSFIELD, CELLARS between brass rules, the porch woodcut, "Rooted in Legacy", three dots, the wine name, "750 ML · First release". The section heading is the horizontal logo (woodcut + wordmark, gap tightened for web), with the round seal as a stamp on the arch. Files: `public/mc/mansfield-woodcut.webp`, `mansfield-logo-horizontal.webp`, `mansfield-seal.webp`. The sepia "smiling, flat cap" variant and the dark seal are not used yet.
- **Decided (2026-12-29):** the first Mansfield wine is the **Merlot**, not the Cabernet Sauvignon shown on the label mockup (user confirmed). Alcohol % stays off the label until it is known.
- **Membership is the primary action.** The section moved up to directly after the collection (second on the page), nav reordered, button now "Become a founding member".
- **Depth behind flat sections:** membership has bordeaux glows and a faint crest watermark; the story has a gold double-arch outline with a glow behind the illustration and a grape prop; the journey has a dusk glow over a gold line drawing of the Cape mountains (Table Mountain's plateau) with vine rows; the footer a soft glow. All drift slightly with scroll; reduced motion keeps them still.
- **Alignment:** membership benefits and journey columns use CSS subgrid, so numerals, headings, text and buttons sit on shared rows (measured equal to the pixel on desktop); both journey actions are now buttons; footer crest aligned to the headings' cap line.
- **Unsplash photos for the journey: not yet in.** unsplash.com is behind bot protection that refuses automated access, the official API needs an access key in a format the credential form can't store, and the Unsplash connector was failing to connect (503). The journey section takes a photo with one line: `--journey-photo: url(...)` on `.mc-journeys`, under the same dusk wash.

## 25. Owner portal demo: "Cellar Door" (2026-12-30)

Asked for: a CRM with member and mailing-list management, plus demo notifications, so the product feels functional. It is sold as an independent business tool. Built as a second page of the demo (`portal.html`, `src/portal/`), linked from the site footer ("Owner portal").

| Area | What works in the demo |
|---|---|
| Dashboard | Greeting, five key-number tiles (sign-ups vs the previous period, subscribed, founding membership, South Africa journey, partners waiting), sign-ups per day or week (7/30/90 days, hover tooltips, table view), next steps, list sizes, recent activity |
| Contacts (CRM) | Search, filters (list, status, source), bulk select → add to list or export, add contact (with consent), contact panel: lists, subscription switch, membership stage, notes, activity timeline, delete |
| Members | Waitlist → Invited → Founding member → Active board; invite one or all; founding members raise a notification |
| Lists | Five lists with size, 30-day growth and last email; segment builder (list, wine, region, stage, join date) with a live count; saved segments |
| Campaigns | Composer with live email preview as a real contact, `{first name}` merge, audience reach, save draft, send test, schedule, send now; opens and clicks climb over about a minute and report by notification |
| Partners | Open/active/declined tabs, application panel, status, reply (moves New → In talks), notes |
| Settings | Business details, notification switches per kind, desktop alerts (browser permission), simulated live activity switch, CSV downloads, reset demo |
| Notifications | Bell with unread count and panel, toasts that sit above open panels, optional desktop alerts; live demo activity every 30–50 s while the tab is visible |

- **Live link:** a sign-up on the website (`toCrm` record) is handed to the portal through `src/crm/inbox.js` (localStorage + BroadcastChannel). With both pages open it arrives in seconds with a toast; otherwise on the portal's next load. In WordPress this becomes a POST to the site's own endpoint.
- **Data:** 164 seeded sample contacts, 8 sample partners, 4 campaigns; all emails on example.com/.net/.org; saved in the visitor's browser only, with a "Demo: nothing is sent" banner. Nothing leaves the browser.
- **Checked:** desktop 1440 and Pixel 7, every view, no horizontal scroll, no console errors; the full site → portal sign-up path; focus is kept in fields while the list re-renders.
- **Open question for the user:** "independent business tool" reads differently from the approved FluentCRM plan (§16). Either keep FluentCRM as the engine behind a branded Cellar Door screen in WordPress (cheaper, proven sending), or build the portal as its own product with its own sending service (more to build, resellable to other brands).

## 26. Sign-up popup and a visible way into the portal (2026-12-30)

- The sign-up buttons further down the page (Become a founding member, Wait for the Merlot, Save a seat, Hear about tastings) now open the sign-up in a popup instead of scrolling to it. The popup is titled with the button's words, keeps the pre-ticked choice and its "Noted" line, and runs the same three steps. It closes with ×, Esc or a click outside, and focus returns to the button. It is the same form, moved into the dialog and back, so progress carries over (`src/bottle/popup.js`). The header and hero "Join the first pour" buttons still scroll to the section. Without dialog support the buttons scroll as before.
- The concept tag (bottom corner) now links to the owner portal: "Owner portal (CRM)". On phones it shortens to "Concept · Owner portal (CRM)".

## 27. Candlelit scenes and the membership video (2026-12-30)

The user supplied four images (1680×944) and a 5-second video of a candlelit toast.

| Where | What | Why there |
|---|---|---|
| Founding membership | The video, muted, at 0.8× speed, on the right two-thirds, fading into the dark behind the heading. Its still (the group toast image) shows before it plays, between loops and as the fallback. | "A seat at the first table" over a table of friends toasting; the dark left side of the scene takes the heading |
| Sign-up section | The long candlelit table, replacing the tasting-room photo | People at the far end, empty table in front: room for the form |
| 21+ check | Two women toasting, people on the left, dark on the right | The first thing a visitor sees is the brand's feeling, not a black screen |
| Sign-up popup | The second long-table shot, dimmed | Opening the popup feels like taking a seat at the table |

- **Video handling:** audio removed, 1280 px, 297 KB WebM / 472 KB MP4 (from 3.4 MB). Loaded only when the membership section comes near; pauses off screen; fades back to the still before each restart so the short clip never visibly jumps. Not loaded at all for reduced motion or data-saver. Phones get the same video, cropped to the faces and fading out under the heading.
- The crest watermark in membership is retired (it competed with the scene); the unused tasting-room wide image is removed.
- Checked on desktop 1440, Pixel 7 and reduced motion: no errors, no sideways scroll, text readable over every scene.

**Update, same day: the video moves to the hero.** At the user's request the candlelit toast now plays behind the whole hero instead of the black, dimmed most on the headline side and fading into the collection at the foot. Membership keeps the still of the same scene, so the clip plays only once on the page. The video downloads only after the page has finished loading, plays while the hero is in view and pauses once the visitor scrolls on; reduced motion and data-saver keep the still. Checked on desktop 1440, Pixel 7 and reduced motion: no errors, no sideways scroll, headline and bottle readable.

## 28. Calmer bottle tops and mockup instructions (2026-12-30)

- The user found the bottle tops too shiny. The glass now fades its reflections from just above the label to about 12% at the neck (a shader tweak in `scene.js`); the capsule is matte black instead of slightly metallic. The body and label sheen are unchanged.
- Header logo enlarged (72 px tall on desktop, 48 px on phones, 46 px between 1101 and 1320 px so the nav stays on one line).
- Mockup instructions for device, product and lifestyle mockups are in `docs/mockups/mockup-instructions.md`, with 12 clean screenshots in `docs/mockups/screens/`.
