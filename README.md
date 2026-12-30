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
| Photo messages, and the line picked by Question 2 | `js/content.js` |
| The web app's link on the share cards | `js/content.js`, `APP_LINK` at the top |
| Words on the other screens | `index.html` (each screen is labelled 1 to 8) |
| Colours | `css/una.css`, the `:root` line |
| Phone layout / computer layout | `css/mobile.css` / `css/desktop.css` |
| Pictures and share cards | `images/` (keep the same file names) |

`js/app.js` runs the quiz. You shouldn't need to change it.

## Good to know

- **Photos stay on the visitor's device.** The app only checks how bright and how green the photo is, to pick a friendly message. The photo doesn't affect the tea.
- **Question 1 picks the tea.** Question 2 only changes the line under the tea's description.
- **The share cards show "Find out at ..." only when `APP_LINK` has a link.** It needs Live Server or a real website to work.
- **Share cards are pictures.** If you rename a tea, update its two cards in `images/share/` too.
- **Ask Una Matcha before you put this online**, because it uses their name, logo and product photos.
