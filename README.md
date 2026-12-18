# Foundations of GIS

An interactive course in geographic information science. Every idea is taught with a hands-on lab: you drag, slide and click, and watch the map and the numbers change.

**Open the course:** https://mehrsachal.github.io/InteractiveLearning/

## What's inside

13 modules and 62 lessons, taught in order so each one builds on the last. Most of them take place in the same imaginary study area, the Sarwan Valley, so the data stays familiar while the ideas get harder.

1. What a GIS sees: layers and features, vector and raster, map scale
2. Where on Earth: coordinates, great circles, ellipsoids and datums, GNSS and RTK
3. Flattening the Earth: projections and their distortions, UTM, coordinate reference systems
4. The vector data model: geometry, attribute tables, topology, line simplification
5. The raster data model: rasterising, bit depth, resampling
6. Asking questions of vector data: spatial selection and predicates, buffers, overlay, Thiessen polygons
7. Raster analysis: local, focal and zonal operations, map algebra, suitability, cost surfaces and least-cost paths
8. Terrain analysis: DEMs, slope and aspect, hillshade, viewsheds, flow and watersheds
9. Filling the gaps: IDW, the semivariogram and kriging, splines
10. Spatial statistics: point patterns, Moran's I, the MAUP, hot spots
11. Remote sensing: spectral signatures, composites, sensor resolutions, indices, classification and accuracy
12. Capturing data in the field and from the air: relief and tilt displacement, the total station
13. Communicating with maps: visual variables, classification, colour, counts and rates, isolines

The full lesson list, with what you do in each one, is in [SYLLABUS.md](SYLLABUS.md).

Each lesson page has learning objectives, a short explanation, the lab, things to try, key terms and a check question. Progress is saved in the browser, and every key term is collected in a glossary.

## Running it locally

You need Node.js 20.19 or newer (22 is what the pipeline uses).

```bash
npm install
npm run dev
```

Then open the address Vite prints, usually http://localhost:5173/.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the development server with live reload |
| `npm run check` | Checks that the syllabus, lesson files, teaching notes and SYLLABUS.md agree |
| `npm run syllabus` | Rewrites SYLLABUS.md from the course data |
| `npm run lint` | Lints the course code and scripts |
| `npm run test:labs` | Renders every lesson in a test browser and works its controls. Pass part of a path to test fewer, as in `npm run test:labs -- terrain` |
| `npm run test:pages` | Renders every page of the site (home, modules, glossary, every lesson) and fails if one crashes or comes out empty |
| `npm run new-lesson -- <module> <id> "Title"` | Creates a lesson from a template and adds it to the syllabus |
| `npm run build` | Builds the site into `dist/` |
| `npm run verify` | Runs check, lint, the lab and page tests and the build, the same steps the pipeline runs |

## How it's published

The site is hosted on GitHub Pages and published by GitHub Actions.

- **Every pull request** runs `.github/workflows/ci.yml`: the course check, lint, the lab and page tests and a build. A red check means something would break on the live site.
- **Every push to `main`** runs `.github/workflows/deploy.yml`: the same checks, then the build is published to Pages. If any check fails, nothing is published and the live site stays as it was.

In the repository's Settings > Pages, the source must be set to **GitHub Actions** for the deploy to work.

## Adding or changing a lesson

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Project layout

```
src/course/          course data and shared code
  syllabus.js        module and lesson order: the single source of truth
  labNotes.js        teaching notes for the original labs
  pages/             home, module, lesson and glossary pages
  kit/               UI controls and geometry, raster and geodesy helpers
  valley/            the Sarwan Valley base map
src/lessons/<module>/<id>.meta.js   a lesson's title and teaching text
src/lessons/<module>/<id>.jsx       its interactive lab
src/visualizations/  the original labs (surveying, photogrammetry, datums and more)
scripts/             course check, lab tests, lesson scaffold, SYLLABUS.md builder
```
