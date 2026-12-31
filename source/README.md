# Roots Nursery, 3D cutaway

An interactive 3D model of the nursery: the building, both floors and the play yard. Arabic by default, English with one button.

## Build

```
npm install
npm run build
```

The finished site is the `dist` folder.

## Open it

Serve `dist` with any static web server, for example:

```
npx serve dist
```

Opening `dist/index.html` straight from the disk may not work, because browsers block modules loaded that way. All paths are relative, so the folder can sit at any address, including a GitHub Pages subfolder.

## Links

- `?lang=en` opens in English, `?lang=ar` in Arabic.
- `#ground` and `#upper` open a floor.
- `#reception`, `#office`, `#class1`, `#bath0`, `#foyer`, `#yard`, `#class2`, `#lab`, `#staff`, `#bath1` open a room.

## Keyboard

Tab moves between buttons. Page Down and Page Up go to the next and previous room, Escape steps back, `+` and `-` zoom, and the arrow keys turn the view when no button is selected.

## Where things are

- `src/content.ts`: every word on the page in both languages, the sample day and the booking link.
- `src/main.ts`: camera positions, clicks, keyboard and what happens each frame.
- `src/rig.ts`: the camera. `src/ui.ts` and `src/style.css`: the panels.
- `src/world/`: the model. `building.ts` is the walls, roof and sign, `rooms.ts` the furniture in each room, `props.ts` the single pieces, `site.ts` the tree, yard, lights and sky, `art.ts` the posters and screens.

## Credits

`public/credits.txt` has the notices for the tree generator and the wood and bark textures. The Cairo typeface is under the Open Font License in `public/fonts/OFL.txt`.
