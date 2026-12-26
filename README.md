# slowsun

A scroll-driven 3D site for slowsun, an invented sparkling herbal drink for the last hour of light. The can has no printed colour: the sky colours it.

This is a concept for a design portfolio. The brand, drink, recipes and prices are made up, and nothing is sold. The sunset times are real, worked out in the browser.

## Run it

No build step. Serve the folder and open it:

    python3 -m http.server

- `js/data.js`: skies, flavours, cities and the sunset maths
- `js/world.js`: the can, sea and sky shaders
- `js/main.js`: scroll timeline, box and sunset section

Uses three.js (MIT), Noto Serif Display, Hanken Grotesk and IBM Plex Sans Arabic (OFL). Licences sit beside the files.
