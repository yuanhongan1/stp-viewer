# STP Viewer PWA - V1.1 prototype

A lightweight iPhone PWA for local STEP/STP viewing. The selected CAD file is read in the browser and is not sent to an application server.

## Current features
- Import `.stp` / `.step`
- Orbit / zoom / pan using touch gestures (Three.js OrbitControls)
- Fit model to view
- Wireframe toggle
- Display color toggle
- Display mesh and triangle counts after import
- Preserve mesh names where provided by the STEP importer
- PWA manifest and service worker shell cache

## Technical stack
- Three.js for WebGL rendering
- occt-import-js 0.0.23 (OpenCascade WebAssembly) for STEP import
- No backend and no account system

## Run locally
Serve this folder over HTTP (not `file://`). For example, with Python installed:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000` on the same device/network. PWA installation requires HTTPS in production (localhost is allowed for local testing).

## Deploy
Upload the folder contents to any static hosting service that provides HTTPS. Then open the HTTPS URL in iPhone Safari, tap Share, and choose Add to Home Screen.

## Important limitations of this prototype
- First load requires network access to download the STEP parser, its WebAssembly runtime, and Three.js from CDNs.
- STEP files are processed locally in the browser; however, performance depends on iPhone memory/GPU and model complexity. The initial target is 10-50 MB, not a guarantee for every assembly.
- The STEP parser is LGPL-2.1. Review and include its license/notice when distributing the app.
- This is an initial prototype, not yet validated against the user's own CAD files or a range of iPhone models.


## Validation sample: 新水壶装配.stp

The supplied STEP file was independently opened with CadQuery/OpenCascade in the development environment. The geometry import completed successfully.

- File size: 3,396,689 bytes (about 3.24 MiB)
- STEP schema: AP214 (`AUTOMOTIVE_DESIGN`)
- Product definitions: 13
- Assembly usage relationships: 12
- Solid bodies: 9
- Faces: 636
- Overall bounding box: 131.637 × 135.095 × 185.420 mm

This confirms the source file contains valid, readable solid geometry. It does **not** yet prove that the PWA parser has rendered it correctly on an iPhone; that still requires deployment and device testing.
