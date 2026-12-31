# Accessibility checks

What the grid supports is described on the [docs site](https://pukal-technologies-madurai.github.io/react-tablio/accessibility/). This page records how it is checked, and what still needs a person.

## Automated

`npm test` and `npm run test:browser` check roles, names, focus, keyboard use, announcements and right-to-left geometry. axe scans the built-in controls, menus, panels, all themes and all color sets in Chromium, Firefox and WebKit, and any serious or critical violation fails the run. Automated scans find only some of the problems people meet.

## Manual: not done yet

Nobody has recorded any of these checks. Fill in the table when you do one, and list problems as issues.

| Check | Version | Software and browser | Date | Result |
|---|---|---|---|---|
| NVDA on Windows | | | | |
| VoiceOver on macOS | | | | |
| VoiceOver on iPhone or iPad | | | | |
| TalkBack on Android | | | | |
| Touch on a real phone | | | | |

### With a screen reader

Use the [keyboard example](https://pukal-technologies-madurai.github.io/react-tablio/examples/keyboard/), then the [grouping](https://pukal-technologies-madurai.github.io/react-tablio/examples/grouping/) and [controls](https://pukal-technologies-madurai.github.io/react-tablio/examples/controls/) examples. NVDA is free: [nvaccess.org](https://www.nvaccess.org/).

1. Tab to the grid. Is its name read, with its number of rows and columns?
2. Move with the arrow keys. Is each value read once, with its column name and row number?
3. Press Enter on a header. Is the new sorting read?
4. Open the column menu with Alt + Down, choose an entry, and close it with Escape. Are you back on the header?
5. Press Enter in a name, clear it and press Enter again. Is the message read, and does the editor stay open?
6. Press Space, then Ctrl + A. Is the selection of the row read?
7. Press Alt + Enter. Is it read that the details opened?
8. In the grouping example, open and close a group with Right and Left. Are its level and state read?
9. Hold Down until the grid has scrolled several screens. Does the reading keep up, and is the row number right?

### On a phone

1. Scroll up, down and sideways. Do the header and pinned columns stay in line with the rows?
2. Hold a header and drag it to another place.
3. Drag the edge of a header to resize its column.
4. Open the column menu and the Columns panel. Do they fit on the screen?
5. Double-tap a cell and type. Does the keyboard cover it?
6. Do the same in the Arabic [languages example](https://pukal-technologies-madurai.github.io/react-tablio/examples/localization/).
