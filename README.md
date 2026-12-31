# What's Your Una?

A two-question quiz that matches people with a matcha. Practice portfolio concept, not affiliated with Una Matcha.

## Open it in VS Code

1. In VS Code, choose **File > Open Folder** and pick this `whats-your-una` folder.
2. Press `Ctrl+Shift+X`, search for **Live Server** (by Ritwick Dey) and click **Install**. You only do this once.
3. Click `index.html` in the left panel, then click **Go Live** at the bottom right.

The quiz opens in your browser and refreshes whenever you save a file.
To see the phone layout, make the browser window narrow.

## Where to change things

| To change | Open |
| --- | --- |
| Tea names, descriptions, scores, shop links | `js/content.js` |
| Which answer leads to which tea | `js/content.js`, near the top |
| Photo messages, the Polaroid captions, and the line picked by Question 2 | `js/content.js` |
| The web app's link on the share cards | `js/content.js`, `APP_LINK` at the top |
| Words on the other screens | `index.html` (each screen is labelled 1 to 8) |
| Colours | `css/una.css`, the `:root` line |
| Sounds | `js/sound.js` |
| Matcha dust: the trail and sparkles | `js/magic.js` |
| Messages for a photo that isn't a matcha | `js/content.js`, `NOT_MATCHA_MESSAGES` |
| How strict the matcha check is | `js/photo-check.js`, `ACCEPT_FROM` |
| The moving matcha cup on Add photo | `js/cup-whisk.js` |
| The whisking pearl | `images/pearl-*.webp` (layers), movement in `css/una.css` |
| The stop-motion opening, and the paper between screens | `js/opening.js` |
| Phone layout / computer layout | `css/mobile.css` / `css/desktop.css` |
| Layout for a phone turned sideways | `css/landscape.css` |
| App name, colours and icons when installed | `manifest.webmanifest`, `images/icons/` |
| Files saved for opening offline | `sw.js` |
| Link preview: its words and picture | the top of `index.html`, `images/link-preview.jpg` |
| Pictures and share cards | `images/` (keep the same file names) |

`js/app.js` runs the quiz. You shouldn't need to change it.

## Good to know

- **Photos stay on the visitor's device.** A small AI model in the browser checks that the photo shows a matcha drink or powder, and the app looks at how bright and how green it is, to pick a friendly message. The photo doesn't affect the tea.
- **The matcha check never blocks anyone.** Visitors can always say "It is matcha, promise" or skip the photo. If the check can't load within 10 seconds, every photo is accepted. It needs Live Server or a real website to work.
- **The check downloads about 37 MB once**, when a visitor opens Add photo. The files are in `check/`. The model is TinyCLIP by Microsoft (MIT licence), run by ONNX Runtime Web (MIT licence).
- **Question 1 picks the tea.** Question 2 only changes the line under the tea's description.
- **The share cards show "Find out at ..." only when `APP_LINK` has a link.** It needs Live Server or a real website to work.
- **Share cards are pictures.** If you rename a tea, update its two cards in `images/share/` too.
- **It opens offline after the first visit.** It always tries the internet first, so visitors get your newest version. If you add or rename a file, update the list in `sw.js` too.
- **Installing and offline use need `https`** (GitHub Pages has it) or Live Server on this computer.
- **If the web address changes,** update the two `https://cfmhn.github.io/...` lines at the top of `index.html`. Link previews need the full address.
- **Ask Una Matcha before you put this online**, because it uses their name, logo and product photos.
