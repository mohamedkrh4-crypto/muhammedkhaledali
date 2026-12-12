# Portfolio — every request, in order

An item leaves this file only when it is done and live. Live site: https://muhammedkhaledali.pages.dev

| # | Request (his words, condensed) | State |
|---|--------------------------------|-------|
| 1 | Build a page that presents him as a professional programmer | done |
| 2 | Use the strongest libraries and methods; scroll should move things, reveal cards, animate impressively | done: GSAP + ScrollTrigger card stack, sticky rail, CSS intro |
| 3 | The page is a display of capability | done: the craft section is the sample |
| 4 | Nothing on it may read as AI-made, 0% AI | done as far as it can be measured: impeccable clean, axe clean, Lighthouse 96/100/100/100 |
| 5 | Publish to GitHub | done: github.com/mohamedkrh4-crypto/muhammedkhaledali |
| 6 | Deploy on Cloudflare Pages through GitHub | done: muhammedkhaledali.pages.dev, redeploys on every push to master |
| 7 | Ask him for everything needed: photos, information | done, answered |
| 8 | Site in English | done |
| 9 | A week is acceptable if needed | noted, not needed |
| 10 | Do not show the sites he has made so far (12 Dec 13:08) | done: no project list, no links, no empty frame |
| 11 | Work section removed entirely, confirmed twice (12 Dec 13:11) | done |
| 12 | Name in his own casing: muhammed khaled ali, lowercase, everywhere | done, including title, meta and OG card |
| 13 | Email muhammed.khaled.kh@gmail.com on the page | done |
| 14 | Phone 01094606019 on the page, he approved it being public | done |
| 19 | The number opens a WhatsApp chat, not a phone call, labelled so a visitor knows it is WhatsApp (12 Dec 13:48) | done: labelled Email / WhatsApp rows, both links open wa.me/201094606019 in a new tab; Contact still shows 01094606019. Corrected in a827af5, verified live |
| 20 | Instagram row in the contact block, clean URL, handle shown, new tab (12 Dec 15:26) | done: instagram.com/muhammed.khaled_a, value @muhammed.khaled_a, rel noreferrer |
| 21 | A cursor of his own, not an ordinary one (12 Dec 15:24) | done: native static SVG arrow with a smaller press state, native text cursor and no touch override; replaced the dot and ring in 850fe7e. Hover and keyboard focus verified in a967047 |
| 22 | AI disclosure on the page, framed as light involvement (12 Dec 15:30) | dropped by him at 15:39: no mention of AI on the page. The footer claim "Built by hand" was replaced with a place-and-year line so the page claims no method at all. |
| 23 | Tab title ends at "front-end dev", nothing after it (12 Dec 15:45, shortened 15:47) | done: "muhammed khaled ali — front-end dev". Share title, alt text and card image still say dakahlia, left alone until he answers. |
| 15 | GitHub profile not linked | done: not linked |
| 16 | Free pages.dev subdomain | done: muhammedkhaledali.pages.dev |
| 17 | Use every applicable skill, not a subset (12 Dec 13:16) | done: impeccable detector, modern-web-guidance scan, axe, Lighthouse, 390/768/1440 renders, 200% zoom, contrast both themes |
| 18 | Photos: real one first, generated variants allowed | real photo on the page; the generated desk variant is unused and unpublished |
| 24 | Share preview matched to the tab: front-end dev, no place (12 Dec 16:08) | done: commit 5e20a666, live head agrees in title, og:title and alt, card re-rendered. WhatsApp keeps its own preview cache with no documented expiry, so a changed URL is the only reliable refetch. |
| 25 | The portrait needs art direction, three treatments to choose from (12 Dec 16:05) | done: press-proof duotone on the real portrait, one settle on entry, static under reduced motion, live in 0f319aa |
| 26 | All three contact rows treated the same, accent only in the arrows and craft labels (12 Dec 16:13) | done: commit f622ae2, live, all three rows measured identical in ink, rule and arrow |
| 27 | Clock keeps real time, and the zone label is not written into the source (12 Dec 16:16) | done: repaints on the minute boundary from the system clock, label from Intl with Africa/Cairo (EET now, EEST in summer), commit f622ae2, live |
| 28 | The tone turns with every card in the deck, four flips instead of one, sheet covering the screen at each (12 Dec 16:13) | done: alternating deck movement. Latest crossing keeps both panels blank until the incoming panel lands, live in f18f4ec |

| 29 | Bring back mobile navigation and motion | done: four section labels, 44px targets and natural-scroll cards at 390px, live in 8a5da3a |
| 30 | Use #0A0A0B for the ground | done: warm panel retained; updated palette and contrast checked in bc7b59b |
| 31 | Jump to sections and Top behind a shutter | done: section jumps do not add URL fragments; Top jumps straight to the hero, moves keyboard focus there and skips the shutter under reduced motion, live in ad47284 |
| 32 | Check how the reference handles the scrollbar | checked: it hides the document scrollbar and allows a native scrollbar in an overflowing chapter. This portfolio's native scrollbar is unchanged pending a choice |
| 33 | Add the incoming-call card with an evasive Decline | done: portrait button opens the card once per load, with Close, Escape and backdrop exits. Keyboard and reduced-motion Decline close immediately. Open WhatsApp opens a draft; it does not send a message. Live in 72c9adc |
| 34 | Show six visual studies without presenting old projects as portfolio work | done: six studies between the portrait and Craft; the editorial study has no byline, live in bdcf16b |

## Open
- The generated desk portrait (variant B) is approved in principle but has no placement. It would need an About block, and an About block needs his say on whether the page mentions his age and his school year.
- Custom domain: not wanted for now, no budget.
