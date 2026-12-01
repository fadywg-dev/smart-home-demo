# Smart Home Demo

A standalone portfolio version of the saved Home Assistant dashboards. The demo uses plain HTML, CSS and JavaScript and serves all images, styles and scripts locally. Device values, weather, cameras, presence and media are fictional. The demo has no Home Assistant, MQTT, TPAP, device API or third-party runtime connections.

## Run locally

From the `SmartHome-Demo` directory, run this with Python 3 and leave the terminal open.

```powershell
python -m http.server 8000 --bind localhost
```

Open `http://localhost:8000/`. If your machine uses the Windows Python launcher, use `py -m http.server 8000 --bind localhost`. Serve the folder over HTTP so the browser can load the ES modules and the local SVG.

- Choose **2D**, **Controller**, **3D Smart Home**, **Living House**, or **Map** in the top navigation. The Controller has a Media subview.
- On **2D**, select a floor, then a zone or icon. Open **All Controls** for grouped room and floor actions. Click outside the drawer or press **Escape** to dismiss it. The map accepts a horizontal floor swipe on a touch screen.
- **Climate** opens four thermostats. **Cameras** opens illustrated previews with day/night and motion controls. **Scenes**, **Mini Player**, weather and notifications are also interactive.
- Switches update across all pages. Browser localStorage retains changes on reload and syncs tabs on the same origin. **Reset Simulation** restores the fictional defaults.

## Publish to GitHub Pages

1. Use a dedicated GitHub repository for the demo. Place the contents of `SmartHome-Demo` at the repository root so `index.html`, `.nojekyll` and `assets/` are at that level. The test directory is optional for publishing. The rest of the recovery workspace and all Home Assistant backups should stay outside the repository.
2. In **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/(root)`, and save. There is no build step. Relative asset links and hash navigation work when the site is served from a repository subpath.
3. Open **Visit site** and confirm the page, SVG floorplan, asset loading and cross-page controls. Browser state is stored per site origin, so your local simulation is separate from the published one.

The demo deliberately includes the supplied floorplan artwork and layout geometry. Review those visuals before publishing them to a public site. [GitHub Pages publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)

## Source fidelity and limitations

The saved dashboard definitions and resource list were inspected alongside the exported floorplan YAML, SVG, CSS, JavaScript, images and local component manifests. The demo takes the active 2D configuration from the backup. It preserves the original `1632 × 963` SVG coordinate system, four floor layers, room boundaries, control positions, floor tabs, drawer layout, colors and lighting transitions. The Controller uses the locally available matching floor image and all nine saved button positions. No live entity configuration or secrets are bundled.

The Nextfloor building contributes original room polygons, openings, walls, furniture footprints and device coordinates. The standalone renderer approximates material shading and furniture meshes and supports room selection, controls, rotation, zoom and a top view. Nextfloor's exact lighting renderer and plan editing, along with the Living House authoring editor, were not reproduced. Living House retains the supplied nighttime artwork and has simulated hotspots and climate controls. Map uses fictional geography, presence and camera locations. Media controls update player state and metadata without streaming audio. Live cameras, geolocation, hardware telemetry, integration administration and Home Assistant automations are outside the simulation.

The Controller uses the original Material Design Icons paths, distributed with their [license](assets/MDI-LICENSE.txt).

## Browser checks

The test starts its own loopback-only HTTP server and uses Chromium. It covers the five pages, room zones, controller pins and 3D rooms, specialized controls, saved and shared state, and iPad and phone viewport emulation.

```powershell
python -m pip install playwright
python -m playwright install chromium
python tests/browser_smoke.py
```

On Windows, the test can use an installed Chrome. Pass `--chrome` with its executable path if Chrome is installed outside the default directory. The Playwright installation is for testing only.
