# Rubik's Tic-Tac-Toe

A browser-based mashup of tic-tac-toe and a Rubik's cube: two players take turns
marking stickers on a 3D cube, then scramble the cube with a turn before the next
player moves. Get three of your marks in a row on any single face to win.

## Running it

This is a static site with no build step. Serve the folder with any static file
server and open it in a browser, for example:

```bash
npx serve .
```

or, using the included PowerShell helper:

```powershell
.\.claude\simple-server.ps1
```

Then open the printed local URL (e.g. `http://localhost:5173`).

## How to play

1. **Place**: click an empty white sticker on the cube to place your mark
   (Player 1 is `X`, Player 2 is `O`).
2. **Move**: after placing, make exactly one cube move (`U`, `D`, `L`, `R`, `F`,
   `B`, or their primed counterparts) using the buttons below the cube.
3. Turns alternate between players. Drag to orbit the camera and inspect every
   face.
4. The first player to line up three of their own marks on a single face wins.
   If every sticker fills up with no winner, it's a draw.

## Tech

Plain HTML/CSS/JS using [Three.js](https://threejs.org/) (loaded via CDN import
map) for the 3D cube — no build tooling or dependencies to install.
