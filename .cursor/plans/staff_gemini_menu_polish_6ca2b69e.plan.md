---
name: Staff Gemini menu polish
overview: Bring Gemini studio polish into a full-page staff photo studio. From the menu dish editor, staff upload or keep the current photo, tap a sparkle button, review on the studio page, and Save publishes the polished photo to the live menu.
todos:
  - id: shared-gemini-client
    content: Add Worker-safe Gemini image-edit client and shared menu studio prompt builder (dining/catering, cake/coffee, steering).
    status: completed
  - id: staff-polish-api
    content: "Add staff-gated polish server function: read menu-images source from R2, call Gemini, write polish draft, return URL. Wire GEMINI_API_KEY through Worker types, .dev.vars example, and deploy secrets."
    status: completed
  - id: dish-editor-ui
    content: Keep inline dish Edit. Show current photo, allow upload, add sparkle button that opens the full-page studio with the chosen or current image.
    status: completed
  - id: studio-page
    content: "Add staff-only full-page studio route: prompt, generate, before/after, retry. Studio Save publishes the polished photo and returns to /menu."
    status: pending
  - id: tests-docs-verify
    content: Add Vitest coverage, AGENTS.md rule, run quality checks, and browser-verify sparkle → studio → save on /menu.
    status: completed
isProject: false
---

# Staff Gemini polish for menu photos

## Goal

Staff on `/menu` can run the same Gemini studio polish the [gemini-image-edit skill](.cursor/skills/gemini-image-edit/SKILL.md) uses today, without Cursor or CLI scripts. First version covers **menu dish photos only**. Home, events, announcements, emails, and gallery stay unchanged.

The live dish photo stays untouched until staff **Save** on the studio page. That is the in-app version of the skill’s “review, then promote” rule.

## Staff experience

Keep the current menu admin pattern: each dish card still has **Edit** and **Delete**. Edit still opens the inline dish form for name, price, description, tags, and photo.

On that editor ([DishEditor.tsx](src/features/menu/admin/DishEditor.tsx)):

- Show the current dish photo when one exists (the editor today only shows a newly chosen file).
- Staff can keep the current photo or choose a new one with the existing `FileUpload`.
- A sparkle icon button sits with the photo controls. Draw it as an app-owned SVG (`currentColor`, no width/height or transform), same as [EditorIcon.tsx](src/components/EditorIcon.tsx). Accessible name: polish photo with AI.
- Sparkle is enabled when there is a current photo or a newly chosen file, and `GEMINI_API_KEY` is configured. Otherwise hide it and keep normal photo upload.
- Tapping sparkle opens a **full-page staff studio**, not an inline polish panel.

Studio route: `/admin/menu/$dishId`, thin route module like [admin.events_.$eventId.tsx](src/routes/_site/admin.events_.$eventId.tsx), `staffPageHead` (noindex), staff session gate, redirect home if not staff. Shared footer still comes from [_site.tsx](src/routes/_site.tsx).

Studio page layout (full page, Bottega header + tokens):

- Back to `/menu`
- Dish name and dining vs catering context
- Source photo (current live photo, or the unsaved file from the dish editor via IndexedDB draft `dish:{id}`)
- Default prompt generated from dish name, description, and section; staff can edit the full prompt and add a steering note
- Generate
- Before/after once Gemini returns
- Retry with the same or edited prompt
- **Save** publishes the polished photo to the live menu, then returns to `/menu`
- Discard/back leaves the live photo unchanged

Studio Save updates **the photo only**. Name, price, description, and tags stay as currently stored in D1. If staff changed those fields in the inline editor, those text edits remain in the existing form draft until they Edit and Save on `/menu`.

Add dish: sparkle is for existing dishes. Staff save the new dish first, then Edit and open the studio. That keeps studio Save pointed at a real `dishId`.

```mermaid
flowchart TD
  menuCard[MenuDishCardEdit] --> dishEditor[InlineDishEditor]
  dishEditor --> photoChoice{CurrentOrNewPhoto}
  photoChoice --> sparkle[SparkleButton]
  sparkle --> studio[FullPageStudio]
  studio --> generate[GeminiPolish]
  generate --> review[BeforeAfter]
  review -->|retry| generate
  review -->|save| publish[ProcessUploadAndSavePhoto]
  publish --> menuBack[ReturnToMenu]
  review -->|discard| menuBack
```

## Prompt defaults

Dining dishes use [diningStudioSceneLines](src/lib/menu/studio-scene.ts); catering dishes use [cateringStudioSceneLines](src/lib/menu/studio-scene.ts). Coffee and cake constraints currently live only in [scripts/import-chownow-photos.ts](scripts/import-chownow-photos.ts); move those into a shared prompt builder so staff polish matches the batch jobs.

## Architecture

Keep the Gemini key on the Worker. The browser never sees `GEMINI_API_KEY`.

1. **Shared client** in `src/lib/gemini/`: model `gemini-nano-banana-2.1`, aspect `1:1`, size `2K`, parse image parts from the generateContent response. Worker code calls this; CLI scripts can keep working and later import the same helper.
2. **Prompt builder** in `src/lib/menu/studio-prompt.ts`: dining/catering scene lines, dish identity, coffee/cake extras, plus staff steering. Unit-test the generated text.
3. **Staff-only server function** (same `requireStaffSession` pattern as [menu.functions.ts](src/lib/menu/menu.functions.ts)):
   - Input: source R2 key under `menu-images/`, prompt text, dish id.
   - Worker reads the source from the `MEDIA` binding (no arbitrary URL fetch).
   - Calls Gemini, writes the result to `menu-images/{dishId}/polish-{stamp}.jpg`.
   - Returns the public `/media/…` or CDN URL.
4. **Browser prep**: if staff chose a new file in the dish editor, downscale it to a Gemini-sized JPEG and PUT it with the existing presign helper ([upload-client.ts](src/lib/r2/upload-client.ts)) under `menu-images/` before or when opening the studio. Current live photos already on R2 skip that PUT; the server resolves the stored URL back to a `menu-images/` key.
5. **Studio Save**: browser fetches the accepted polish result, runs existing `processDishPhoto` + `uploadDishImage`, then `saveDish` with the dish’s current text fields and the new image variants. Guests see the new photo only after this Save.
6. **Secrets**: add `GEMINI_API_KEY` to [worker-configuration.d.ts](worker-configuration.d.ts), [.env.example](.env.example) Worker block (`.dev.vars`), and [deploy.yml](.github/workflows/deploy.yml) secret bulk. Production also needs the GitHub Actions secret set.

Do not send 100 MB originals through the Worker. Cap source bytes (same order as gallery rehost, about 8 MB after downscale). Cap prompt length. Reject keys outside `menu-images/`.

## UI and copy

- Dish editor stays the text/photo form; add current-photo preview and the sparkle control. [DishEditor.tsx](src/features/menu/admin/DishEditor.tsx) is already over 100 lines, so keep sparkle wiring small and put studio UI in `src/features/menu/admin/DishPhotoStudio.tsx`.
- Pass `sectionName` and current `imageUrl` from [EditableDish.tsx](src/features/menu/admin/EditableDish.tsx) / [MenuPage.tsx](src/features/menu/MenuPage.tsx).
- English strings in [staff.ts](src/content/en/staff.ts).
- Studio styles in a menu studio stylesheet (or [menu.css](src/features/menu/menu.css) if the rules stay small) using Bottega tokens only.
- Show a waiting state while Gemini runs; disable Save until a polish result is accepted on the page.

## Docs

- Add an AGENTS.md rule: staff menu polish is a full-page studio opened from the dish editor sparkle; Gemini is Worker-proxied; the key stays server-side; the live photo changes only after studio Save.
- Point the Cursor skill at the shared prompt builder; CLI remains the agent path for non-menu media.

## Tests and verification

Vitest:

- Prompt builder: dining vs catering, cake/coffee extras, steering appended.
- Gemini response parser: image part present / missing / API error.
- Source-key allowlist: only `menu-images/` keys.

Then run `bun run quality`. Browser-check as staff: Edit a dish, sparkle with the current photo, sparkle after choosing a new file, edit the prompt and retry, Save and confirm `/menu` shows the new photo, discard and confirm the old photo remains. Confirm sparkle is hidden when `GEMINI_API_KEY` is unset. Check the studio layout on desktop and a phone-width viewport.

## Out of scope for this version

Home/hero/story/cards, events, announcements, email photos, gallery stills, automatic polish on save, sparkle on Add dish before the dish exists, and Pasta Club cutouts.
