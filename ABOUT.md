---
documentationVersion: 1
visuallyjsVersion: 2
ready: true
---

# AV Schematic in Svelte

Build audiovisual wiring diagrams with a searchable library of devices, custom device templates, connector compatibility validation, automatic cable styling by signal type, editable orthogonal cable routing and DXF export for CAD applications.

> **For coding agents.** This guide explains how the starter works and where to make changes. If you already have it running, jump to [Architecture](#architecture).

## Architecture

`Workspace` brings the device library, surface and property panes together. `useEditor` coordinates selection and keeps reusable library templates separate from device instances on the drawing.

[Workspace.svelte](src/Workspace.svelte) calls `useEditor` inside `SurfaceProvider`. [editor.svelte.js](src/editor.svelte.js) holds panel state in runes and exposes it through `editor.value` to the workspace.

## Project structure

- [Workspace](src/Workspace.svelte) renders the library, canvas and property panels using `useEditor`.
- [App](src/App.svelte) composes the views and binds their inputs.
- [editor.svelte.js](src/editor.svelte.js) — `useEditor` manages the selection, editable templates and local library storage.
- [Global styles](src/styles.css) provide the entry point for the layout and theme.

## Initialisation

[main.js](src/main.js) imports the stylesheet and mounts `App` on the `app` element in [index.html](index.html). [Vite](vite.config.js) compiles Svelte components with the Svelte plugin. Keep the mount target in sync with the host element when embedding the workspace. App receives `/dataset.json` as its URL. Serve the [sample](public/dataset.json) at the site root.

## Data model

The [sample dataset](public/dataset.json) includes these fields on its first node.

```json
{
  "id": "mic-1",
  "left": 60,
  "top": 60,
  "type": "device",
  "deviceId": "MIC-1"
}
```

The graph uses `id` for connections and `deviceId` for the equipment designation. Keep the internal id stable when renumbering equipment. The position belongs to the placed instance.

## Rendering

Workspace places the device library and properties panel beside the canvas. The dark flag controls the theme class.

## User interactions

Select a device and open Properties. The button calls `setPropertiesOpen` and updates both the expanded state and the pane visibility. Editing the placed device routes changes to `updateNode` on the model. Editing a library template changes the reusable definition instead.

## Custom functionality

`saveTemplate` updates the reusable library. The editor persists library entries in browser storage, separately from the graph. `downloadDxf` uses text measurements to place port labels in the exported drawing.

## Extending the application

Renumber the first microphone in [dataset.json](public/dataset.json) by editing `deviceId`. Reload and inspect the new designation. Check that the microphone still occupies its original position and that its cable endpoints remain attached.

## Related documentation

See [Building a rich content app](https://visuallyjs.com/docs/apps/building-an-app?lib=svelte) for component setup and [Adding interactivity](https://visuallyjs.com/docs/apps/adding-interactivity?lib=svelte) for event handling.
