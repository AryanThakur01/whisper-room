# Stitch Prompt: Claymorphism

*Phase 3: Design · 10 December 2026*

Generates every MVP screen in a claymorphic style, desktop and mobile. Screens follow the [PRD](../../phase-02/prd.md) and [user flows](../user-flows.md). Paste everything in the block below into Stitch.

```text
Design all screens of a web app called "Whisper Room" in a CLAYMORPHIC (soft 3D clay) style. Generate every screen twice: a desktop frame (1440 x 900) and a mobile frame (390 x 844). Name each frame "<number> <screen name> / Desktop" or "/ Mobile".

WHAT THE PRODUCT IS
Whisper Room is a private, end to end encrypted one to one chat. One person (the host) enters a display name, picks how long the chat lasts (1, 6, 12 or 24 hours), and gets a share link. The other person (the guest) opens the link, enters a display name and joins. There are no accounts and nothing is saved: the chat ends when either person ends it, closes the tab, or the time runs out.

VISUAL STYLE: CLAYMORPHISM
- Soft, puffy, 3D shapes that look like smooth modelling clay: friendly and tactile, but clean and grown up, not childish.
- Background: warm off white #F6F3EE with two or three very large, blurred-edge pastel clay blobs drifting at the edges (lavender #DCD3F5, mint #CDEBDD, peach #F8D9C4), kept behind content at low contrast.
- Clay surfaces (cards, buttons, bubbles, inputs): solid pastel or white fills with THREE shadows: an outer soft drop shadow (0 16px 32px rgba(60,40,90,0.14)), an inner highlight top left (inset 6px 6px 12px rgba(255,255,255,0.75)) and an inner shade bottom right (inset -6px -6px 12px rgba(60,40,90,0.10)). This makes them look inflated.
- Main cards: white #FFFFFF clay. Secondary surfaces: lavender #EEE9FB. Inputs: slightly sunken white with only the inner shade.
- Primary colour: deep violet #5B3FD9 clay for the primary button, focus rings, the Online dot, the countdown and links. Danger: coral red #C2412D clay for destructive actions and the key mismatch warning.
- Outgoing message bubbles: violet #5B3FD9 clay with white text. Incoming bubbles: white clay with dark text.
- Text: primary #1F1A33, secondary #5A5470. All text must meet WCAG AA contrast on its surface.
- Very round corners: 32px for cards, 22px for buttons and inputs, 24px for message bubbles, full pill for chips and segmented controls.
- Font: Plus Jakarta Sans (or Nunito as a fallback). Headings 700, body 500. Generous spacing on an 8px grid.
- Icons: chunky rounded line icons, 2px stroke. Key moments use small 3D clay objects instead of icons: a clay padlock, a clay hourglass, a clay check mark, a clay broken link, a clay warning triangle.
- No glass or blur on content, no stock photos, no people illustrations, no emoji.

INTERACTION STATES AND SMALL DELIGHTS (show them on the relevant components)
- Hover on a clay button or card: it lifts 3px and the drop shadow grows; the primary button also gets a slightly brighter top highlight.
- Pressed: it squashes (scale 0.97) and the inner shade deepens, like pressing clay.
- Focus: a 3px violet outline with 3px gap, always visible.
- Disabled: pastel fill fades to #E7E4EE, shadows flatten, text #9A95AC.
- Segmented control (chat lifetime): the selected option is a raised clay pill that slides between options.
- Send button: on hover the paper plane icon tilts up slightly; after sending, a tiny clay puff appears.
- Countdown: a chunky clay ring that empties as time passes, with the hourglass clay object beside it.
- Waiting state: three clay dots gently bouncing in sequence.
- Keep every effect small and calm; motion should feel soft, never flashy.

SPACE AND LAYOUT RULES
- Desktop must use the full width. Never place a single small card in the middle of a big empty screen. Use a content area of about 1280px with two columns or a main panel plus a side panel, so every desktop screen feels designed for a wide screen.
- Fill space with useful content, never filler: what is happening, what happens next, privacy facts, the time remaining.
- Mobile is a single column designed for the thumb: primary actions near the bottom, nothing squeezed, nothing that looks like a shrunken desktop.
- Keep every screen calm. One primary action per screen. Short copy. If a screen feels busy, remove things rather than shrinking them.
- Use the pastel clay blobs and small 3D clay objects to avoid emptiness, but never more than one clay object per screen section, and never behind text.

SHARED DESKTOP ELEMENTS
- Top bar across the full width: "Whisper Room" wordmark with a small lock mark on the left; on the right, a small mint clay chip "End to end encrypted" with a clay padlock.
- Privacy facts block, reused on the Home, Share and Join screens, as three small clay tiles in different pastels (lavender, mint, peach) with an icon and one line each: "No account needed", "Nothing is stored", "Ends when time runs out".

SCREENS

1. HOME (START A CHAT)
Desktop: two columns. Left (about 55%): headline "Private chat from a link.", sub line "End to end encrypted. No account. Nothing stored.", then the three privacy fact tiles, and a simple three step strip "Start, Share the link, Talk" with numbered clay circles connected by a soft dotted line. Right (about 45%): a large white clay card with a "Your name" sunken clay input (placeholder "Guest"), a "Chat lasts" segmented control (1 h, 6 h, 12 h, 24 h, with 24 h selected as a raised clay pill), helper text "Up to 24 hours. The chat ends for both of you when time runs out.", and a full width violet clay primary button "Start a chat".
Mobile: headline and sub line at the top, the card below it, the privacy facts as a compact horizontal row of three small tiles, the primary button pinned near the bottom.

2. SHARE LINK (WAITING FOR THE GUEST)
Desktop: two columns. Left: card titled "Your chat is ready", the link in a long sunken clay field (whisperroom.app/r/k7Qm2x#a91f…) with a "Copy link" clay button beside it; also show the "Copied" variant with a check icon. Below: "Send this link to one person. The chat locks once they join." Right: a status panel with the chunky clay countdown ring with the clay hourglass showing "23:59:41 left", three bouncing clay dots with "Waiting for the other person to join…", and a short checklist "Keys created on this device", "Link ready", "Waiting for guest" (first two ticked). Secondary text button "Cancel chat" at the bottom.
Mobile: the link field and a full width "Copy link" button, a "Share" button beneath it, the countdown ring smaller, then the waiting status. "Cancel chat" at the bottom.

3. JOIN (OPENED FROM A LINK)
Desktop: two columns. Left: "Alex invited you to a private chat" (use the host's display name), sub line "Messages are end to end encrypted and disappear when the chat ends.", and the privacy fact tiles. Right: white clay card with "Chat ends in 23 h 41 m" in violet beside the clay hourglass, "Your name" input, and primary button "Join chat".
Variant 3b, securing: the same card shows a calm progress state with three quiet steps, "Checking the invite", "Exchanging keys", "Securing the session", with the current step animated (violet), done steps ticked.
Mobile: single column, card below the invite text, button near the bottom.

4. CHAT (MAIN SCREEN)
Desktop: two panels that together fill the 1280px content area. Left: the conversation (about 900px) on a large lavender clay panel. Right: a white clay details panel (about 340px).
- Header above the conversation: circle avatar with the initial "S", name "Sam", status "Online" with a violet dot, and on the right a "Verify" button (shield check icon) and an "End chat" secondary button.
- Conversation: a centred system notice at the top "Chat secured. Only the two of you can read these messages." Incoming messages are white clay bubbles on the left; outgoing messages are violet clay bubbles on the right. Small timestamps; outgoing messages show "Sending" (clock icon) or "Sent" (single tick). Show a realistic 10 message conversation between two friends planning a weekend trip, including one longer multi line message.
- Composer at the bottom: sunken white clay text field "Type a message", a small character counter that appears near the limit "3,980 / 4,000", and a round violet clay send button with a paper plane icon.
- Details panel: the other person (large avatar, name, Online), the clay countdown ring "Chat ends in 5 h 12 m", "Lifetime: 6 hours", a "Verify this chat" row explaining "Compare a safety code to make sure nobody is in the middle", and an "End chat" danger outline button at the bottom.
Mobile: full screen conversation. Header shows avatar, name, Online dot, and a compact countdown chip "5 h 12 m". The Verify and End chat actions live in a "more" menu (three dots) that opens a bottom sheet with the details panel content. Composer stays at the bottom.

5. CHAT NOTICES (separate frames of the chat screen, desktop and mobile)
5a. Other person offline: header status "Offline" with a grey dot; their last message stays; your new messages show "Sent".
5b. Message rejected: a centred system notice in the conversation with a warning icon, "A message failed verification and was discarded."
5c. 5 minutes left: a soft peach clay notice with the clay hourglass pinned under the header, "This chat ends in 5 minutes. Messages will disappear."
5d. Other person left: system notice "Sam left the chat", composer disabled, and a primary button "Start a new chat" in its place.

6. VERIFY POPUP
A white clay modal over the softly dimmed chat, with the clay padlock above the title. Title "Verify this chat". Text "Compare this code with Sam over a call or in person. If it matches, nobody is in the middle." The safety code as 12 groups of 5 digits in a 4 x 3 grid of small lavender clay tiles, monospace. Buttons: "Copy code" (secondary) and "Done" (primary). On mobile, show it as a bottom sheet.

7. END CHAT CONFIRMATION
Modal (desktop) or bottom sheet (mobile): "End this chat?", "All messages will be erased for both of you. This can't be undone.", buttons "End chat" (danger) and "Keep chatting".

8. CHAT ENDED
Desktop: two columns. Left: large clay check mark object, "Chat ended", "Nothing from this conversation was saved." Right: the same start card as the Home screen (name, lifetime, "Start a new chat"), so the screen is useful, not empty.
Mobile: the message at the top, the start card below.

9. CHAT EXPIRED
Same layout as Chat ended, with an clay hourglass object, "This chat has expired", "Its time ran out, so everything was erased."

10. LINK FULL
Same two column layout. Left: clay padlock object, "This chat is full", "Someone has already joined. Ask for a new link." Right: start card "Start your own chat".

11. LINK EXPIRED
Same layout. Left: clay broken link object, "This link has expired", "The chat ended or its time ran out. Ask for a new link." Right: start card.

12. KEY MISMATCH WARNING
Same layout. Left: coral clay warning triangle object, "This chat couldn't be secured", "The keys didn't match the invite link, so we stopped before anything was sent. Ask the person to send the link again." Right: start card.

DO NOT INCLUDE
Login or sign up, user profiles, a list of chats, settings pages, search, typing indicators, read receipts, "delivered" ticks, reconnecting banners, file or image upload, emoji pickers, voice or video buttons, ads, or any marketing navigation (no Pricing, About or Blog links).
```
