# TeeCraft brief

This is the owner's brief from 31 December 2026, word for word.

Act as the design director and lead front-end designer of a small studio. Your work is known because each site could belong to only one client. Use Claude Design to make a clickable, multi-screen website for TeeCraft. It should feel like a finished product that a customer could use today.

## The business
- TeeCraft. We sell custom tee shirt designs, customer visit our website to design custom design and roder their tee shirts
- Type of business: Clothing shop. People who visit this kind of website look for: size guide, photos on real people, returns, what is in stock. Make those easy to find.
- Real items and prices: Down Showlder Tees; Tank tops; NBA tee; Football Tee; Regular Tees.
- Visitors come to find the right product, trust it and buy it on a phone in a few minutes. Most are on a phone.
- They need to see: delivery cost, returns and stock, next to the buy button.

## The look, chosen by the owner
- Vibe: classic and elegant. Shapes: square corners, fine lines, even spacing. Photos: slow, detailed shots with soft shadows. Wording: polite and precise.
- Lettering: Marcellus for headings, Anek Latin for text. These are free Google Fonts.
- Colors: main #17644c for buttons and headings; second #5a4a1f for footer and section blocks; accent #d8b24a for offers and small highlights; page background #e8f2ed; text #0f2e25 for reading text.
- Text on the main color is white, on the second color white, on the accent #0f2e25. Do not use the accent for text on a light background. Tints and shades of these five are fine. Add no other colors, except for error and success messages.
- Layout: Editorial layout: wide margins, a narrow reading column, pictures at different sizes with captions beside them.
- Type: Modular scale of 1.333. Headings at regular weight, never bold. Careful spacing.
- Motion: Slow and quiet crossfades, 250 to 300ms.

## Start with three directions
Put three versions of the first screen on the canvas, side by side, at computer width with the phone version under each. Name the artboards Direction A, Direction B and Direction C. They must differ in concept, layout and signature element, not only in color. Under each, write its concept in one sentence and what it gives up. Say which one you would defend, then stop and let me choose or mix.

For each direction decide:
1. The concept in one sentence, taken from this trade and this place.
2. One signature element that people will remember. Look for it in the material, the packaging, the label, the way the product is folded, stacked or displayed. Give it a job: it holds the items, shows progress or takes input. A picture alone is not enough. Use it in the first screen, once in the middle and in the confirmation screen.
3. The type scale, grid and spacing scale.
4. How the first screen differs from the usual site in this trade.
Test each one: if another business could swap in its name and the design would still fit, the concept is too general. Change it.

## Screens and flows, after I choose
Build every screen in the chosen direction as one clickable sample. Give each artboard a clear name, such as "Cart, phone, empty". Keep the other two directions on the canvas.
The first screen shows a real product, its price and a way to buy it, not a slogan over a stock photo. The signature element and the main action fit in it without scrolling, at 375 x 740 and at 1280 x 800.
- Home, about and contact. The contact form checks each field and shows a success message.
- Shop: product list with a useful filter, product page with choices, cart that opens without leaving the page, checkout as a guest, order confirmation. Show the full cost, with delivery, before payment. Quantity and totals must really change.
Every link and button works. Keep what people enter while they move between screens.

## UX laws to apply
- Hick's Law: one primary action per screen. Show the few best choices first and the rest on request.
- Fitts's Law: touch targets of at least 48px, with the main action in the thumb zone on phones.
- Jakob's Law: menu, search, forms and Back work the way people already expect. Be original in the look, not in the controls.
- Miller's Law, chunking and proximity: group related facts. Let space show the grouping before you reach for lines or boxes.
- Von Restorff Effect: only one element per view gets the strongest color. If everything stands out, nothing does.
- Doherty Threshold: respond to every tap within 400ms. Use optimistic updates or skeletons that match the final layout.
- Tesler's Law and Postel's Law: the site does the hard work. Fill in what it knows, choose the most likely option in advance and say so, and accept phone numbers and dates in any common format.
- Goal-Gradient Effect: show real progress in every multi-step flow and say what comes next. Never fake it. On a phone these steps stand alone: hide the site menu, keep the next button in reach at the bottom and give a clear way back.
- Peak-End Rule: design the confirmation screen as carefully as the first screen. It says what happens next and when.

## Visual craft
- Set design tokens first: color roles, type scale, spacing, radius, elevation and motion. Use only tokens after that.
- Spacing on an 8-point scale, with clearly more space between groups than inside them. Vary the rhythm from section to section.
- Type: 17 to 18px body text, 60 to 75 characters per line, tighter line height on large headings, balanced headline breaks, tabular figures for prices. Set a time, a price and a long name in the heading font: if the figures read badly, use the text font for them.
- Use the palette by role and by area: about 60% background, 30% main and second, 10% accent.
- Compose phone and computer separately. At 375px reorder and crop for the phone, do not just stack the columns. Keep a field and the picture it changes on the same screen.
- Concentric corners, optical alignment, consistent icon weight and one light direction for every shadow.

## States and access
- Every control has default, hover, focus-visible, pressed, disabled, loading and success states.
- Every list and form has empty, loading, error and full states. Errors sit by the field, say what happened and how to fix it, and keep what was typed. Removing something offers Undo.
- Motion explains a change: where something came from or where it went. Animate transform and opacity only, let new input interrupt it, and respect prefers-reduced-motion.
- WCAG 2.2 AA: text contrast of 4.5:1 or more, full keyboard use, real labels, headings in order, no meaning by color alone.

## Do not use
- a centered headline with a small pill label above it and two buttons below
- purple or blue gradients, gradient text, glass panels, glowing blobs or grid-dot backgrounds
- three equal cards with an icon in a tinted square, or the same rounded card with a soft shadow used for everything
- tiny capital labels above headings, sections numbered 01, 02, 03, or arrows after every link
- emoji as icons, or a stock icon next to every line of text
- every section with the same height, the same centered heading and the same fade-in on scroll
- invented statistics, reviews, awards, logos or counters
- filler words such as elevate, seamless, unlock, empower, next-level, crafted with passion
- crescents, domes, lanterns or Arabic-style lettering as decoration, unless the owner asked for them

## Content
- Write real, specific text from the facts above: plain words, short sentences, buttons that name the action, such as "Add to cart".
- Do not invent facts. Where one is missing, write [MISSING: what you need]. If a flow cannot work without it, such as a delivery fee or open times, use a simple value with the word "sample" beside it, and list it for me at the end.
- For each photo, make a composed placeholder in the palette at the right crop, with a short shot note, such as "Close-up, daylight, hands at work". Draw a small scene at a natural scale: a surface, the subject and the light. No plain gray boxes and no enlarged icons. Draw icons and illustrations as SVG in one style.
- This is a sample: no real payments, sign-in or saved data. Mark it as a sample in the footer.

## Build limits
- If a web font cannot load, use the closest available font and tell me.
- Save colors, lettering, spacing and buttons as one set of tokens, with names a developer can use.
- Add a short note beside each decision that the picture alone does not explain. Claude Code will build from this design.
- It will later be built with Next.js with TypeScript and Tailwind CSS, so design only what that can do.

## Before you show me
Check it at 320, 375, 768 and 1280px. Measure text contrast and look for sideways scrolling. Try the longest name and message a customer might type. Go through each flow as a first-time customer. Remove one decoration that does no work. Fix what you find.
Then give me the concept in one sentence, the signature element, everything marked MISSING or sample, and one question about what to change.
