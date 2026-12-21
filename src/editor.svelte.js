import { useSurface } from '@visuallyjs/browser-ui-svelte';
import { Port, uuid, EVENT_DESELECT, EVENT_SELECT, EVENT_SELECTION_CLEARED, EVENT_EDGE_REMOVED, EVENT_NODE_REMOVED, EVENT_CANVAS_CLICK, EVENT_EDGE_CLICK, EVENT_VERTEX_TAP, EVENT_DATA_LOAD_END, CONNECTOR_TYPE_ORTHOGONAL, PLUGIN_TYPE_KEYBOARD_SHORTCUTS, PLUGIN_TYPE_LINE_CROSSINGS } from '@visuallyjs/browser-ui';
import Device from "./Device.svelte";
import edgeMappings from './edge-mappings';
import { DEVICE_LIBRARY, createBlankTemplate } from './devices';
import { Exporter } from '@visuallyjs/browser-ui-export';
import { SIGNAL_TYPES, CONNECTOR_TYPES, CONNECTOR_TO_SIGNAL, DEVICE_TYPES, generateCableId, generateDeviceId } from "./definitions";
import { getContext, untrack } from "svelte";
export const grid = {
  width: 20,
  height: 20
};
export const surfaceOptions = {
  zoomToFit: true,
  plugins: [PLUGIN_TYPE_KEYBOARD_SHORTCUTS, PLUGIN_TYPE_LINE_CROSSINGS],
  edges: {
    activeFiltering: true,
    allowLoopback: true,
    connector: {
      type: CONNECTOR_TYPE_ORTHOGONAL,
      options: {
        cornerRadius: 4,
        stub: 20
      }
    },
    editable: true,
    detachable: true,
    allowUnattached: true,
    propertyMappings: edgeMappings(),
    types: {
      default: {
        overlays: [{
          type: 'Label',
          options: {
            id: 'cable-start-label',
            location: 0.2,
            label: '{{cableId}}'
          }
        }, {
          type: 'Label',
          options: {
            id: 'cable-end-label',
            location: 0.8,
            label: '{{cableId}}'
          }
        }]
      }
    }
  },
  vertices: {
    nodeTypes: {
      device: {
        component: Device
      }
    }
  }
};
function portSpec(port) {
  const parentData = port.getParent()?.data;
  return parentData?.ports?.find(p => p.id === port.id) ?? port.data;
}
function canConnect(source, target) {
  if (source === target) return false;
  if (source instanceof Port && target instanceof Port) {
    if (source.getParent() === target.getParent()) return false;
    const src = portSpec(source);
    const tgt = portSpec(target);
    if (!src || !tgt) return false;
    if (src.direction !== 'output' || tgt.direction !== 'input') return false;
    if (src.connectorType !== tgt.connectorType) return false;
  }
  return true;
}
export const modelOptions = {
  beforeStartConnect: source => {
    if (source instanceof Port) {
      const connectorType = portSpec(source)?.connectorType;
      const cableType = connectorType ? CONNECTOR_TO_SIGNAL[connectorType] : undefined;
      if (cableType) return {
        cableType
      };
    }
    return true;
  },
  beforeConnect: (source, target) => canConnect(source, target),
  beforeMoveConnection: (source, target) => canConnect(source, target),
  nodeFactory: (model, _type, data, complete) => {
    const device = data;
    complete({
      ...data,
      id: uuid(),
      deviceId: generateDeviceId(device.category, model)
    });
    return true;
  },
  edgeFactory: (model, _type, data, complete) => {
    const cable = data;
    complete({
      ...data,
      type: 'cable',
      cableId: cable.cableId || generateCableId(model)
    });
    return true;
  }
};
const LIBRARY_STORAGE_KEY = 'av-schematic-library';
function loadLibrary() {
  try {
    const raw = localStorage.getItem(LIBRARY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore malformed or unavailable localStorage and fall back to defaults.
  }
  return structuredClone(DEVICE_LIBRARY);
}
export function useEditor(url) {
  const surface = useSurface();
  let model = $derived.by(() => surface.current?.model);
  let library = $state.raw(loadLibrary());
  let libraryOpen = $state.raw(true),
    setLibraryOpen = next => {
      libraryOpen = typeof next === "function" ? next(libraryOpen) : next;
    };
  let propertiesOpen = $state.raw(true),
    setPropertiesOpen = next => {
      propertiesOpen = typeof next === "function" ? next(propertiesOpen) : next;
    };
  let dark = $state.raw(localStorage.getItem('av-schematic-theme') === 'dark');
  $effect(() => {
      try {
        localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(library));
      } catch {
        // Ignore storage quota or private-mode errors.
      }
    });
  let query = $state.raw(''),
    setQuery = next => {
      query = typeof next === "function" ? next(query) : next;
    };
  let activePortTab = $state.raw('input'),
    setActivePortTab = next => {
      activePortTab = typeof next === "function" ? next(activePortTab) : next;
    };
  let draft = $state.raw(null);
  let draftId = $state.raw(null);
  let selection = $state.raw({});
  let collapsedCategories = $state.raw(new Set());
  $effect(() => { void [surface.current, model]; return untrack(() => {
      if (!surface.current || !model) return;
      surface.current.setGrid(grid);
      function sync(openProperties) {
        if (!surface.current || !model) return;
        const current = model.getSelection();
        const nodes = current.getNodes();
        const edges = current.getEdges();
        const node = nodes.length === 1 && !edges.length ? nodes[0] : undefined;
        const edge = edges.length === 1 && !nodes.length ? edges[0] : undefined;
        selection = {
          node,
          edge,
          device: node && {
            ...node.data
          },
          cable: edge && {
            ...edge.data
          }
        };
        if (openProperties && (nodes.length || edges.length)) propertiesOpen = true;
        const connected = new Set([...nodes.flatMap(item => item.getAllEdges().map(cable => cable.id)), ...edges.map(item => item.id)]);
        for (const element of surface.current.getContainer().querySelectorAll('[data-vjs-edge]')) {
          element.classList.toggle('av-connected-cable', connected.has(element.getAttribute('data-vjs-edge') ?? ''));
        }
      }
      const onSelect = () => sync(true);
      const onChange = () => sync(false);
      const onEdge = ({
        obj
      }) => model.setSelection(obj);
      const onVertex = ({
        obj
      }) => model.setSelection(obj instanceof Port ? obj.getParent() : obj);
      const onCanvas = () => model.clearSelection();
      const selectionEvents = [EVENT_SELECT, EVENT_DESELECT, EVENT_SELECTION_CLEARED];
      const changeEvents = [EVENT_NODE_REMOVED, EVENT_EDGE_REMOVED, 'node:updated', 'edge:updated', 'edge:added', EVENT_DATA_LOAD_END];
      selectionEvents.forEach(event => model.bind(event, onSelect));
      changeEvents.forEach(event => model.bind(event, onChange));
      surface.current.bind(EVENT_EDGE_CLICK, onEdge);
      surface.current.bind(EVENT_VERTEX_TAP, onVertex);
      surface.current.bind(EVENT_CANVAS_CLICK, onCanvas);
      onChange();
      return () => {
        selectionEvents.forEach(event => model.unbind(event, onSelect));
        changeEvents.forEach(event => model.unbind(event, onChange));
        surface.current.unbind(EVENT_EDGE_CLICK, onEdge);
        surface.current.unbind(EVENT_VERTEX_TAP, onVertex);
        surface.current.unbind(EVENT_CANVAS_CLICK, onCanvas);
      };
    }); });
  $effect(() => { void [model, url]; return untrack(() => {
      if (!model) return;
      const request = new AbortController();
      async function load() {
        try {
          const response = await fetch(url, {
            signal: request.signal
          });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const data = await response.json();
          if (!request.signal.aborted) model?.load({
            data,
            incremental: false
          });
        } catch (error) {
          if (!request.signal.aborted) console.error('Could not load schematic dataset', error);
        }
      }
      void load();
      return () => request.abort();
    }); });
  let libraryGroups = $derived.by(() => {
    const groups = new Map();
    for (const item of library) {
      const key = item.template.category?.trim() || '';
      const items = groups.get(key) ?? [];
      items.push(item);
      groups.set(key, items);
    }
    const categoryKeys = new Set([...DEVICE_TYPES.map(type => type.name), ...groups.keys()].filter(Boolean));
    return [...categoryKeys, ''].flatMap(key => {
      const items = groups.get(key);
      const label = key ? key.replace(/-/g, ' ').replace(/\b\w/g, char => char.toUpperCase()) : 'Other';
      return items ? [{
        key,
        label,
        items
      }] : [];
    });
  });
  function setCategoryOpen(key, open) {
    collapsedCategories = (previous => {
      if (previous.has(key) === !open) return previous;
      const next = new Set(previous);
      if (open) next.delete(key);else next.add(key);
      return next;
    })(collapsedCategories);
  }
  let searchQuery = $derived.by(() => query.trim());
  function filterLibrary(query) {
    if (!query) return [];
    const matcher = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu');
    return library.flatMap(item => {
      const {
        manufacturer,
        model
      } = item.template;
      const matches = [manufacturer, model].map(text => ({
        text,
        ranges: [...text.matchAll(matcher)]
      }));
      if (matches.every(({
        ranges
      }) => ranges.length === 0)) return [];
      const segments = [];
      for (const [index, {
        text,
        ranges
      }] of matches.entries()) {
        if (index > 0) segments.push({
          text: ' ',
          match: false
        });
        let end = 0;
        for (const match of ranges) {
          if (match.index > end) segments.push({
            text: text.slice(end, match.index),
            match: false
          });
          segments.push({
            text: match[0],
            match: true
          });
          end = match.index + match[0].length;
        }
        if (end < text.length) segments.push({
          text: text.slice(end),
          match: false
        });
      }
      return [{
        item,
        segments
      }];
    });
  }
  function editCable(changes) {
    if (selection.edge) model?.updateEdge(selection.edge, changes);
  }
  function deleteCable() {
    if (selection.edge) model?.removeEdge(selection.edge);
  }
  function resetRouting() {
    if (selection.edge) surface.current?.clearPathEdits(selection.edge);
  }
  function deleteDevice() {
    if (selection.node) model?.removeNode(selection.node);
  }
  // PaletteComponent captures its data generator when it attaches.
  let currentLibrary = $state.raw(library);
  $effect(() => {
      currentLibrary = library;
    });
  const paletteData = element => {
    const libraryId = element.getAttribute('data-library-id');
    const template = currentLibrary.find(item => item.libraryId === libraryId)?.template;
    return template ? structuredClone(template) : {};
  };
  function editTemplate(id) {
    draftId = id ?? null;
    const template = library.find(item => item.libraryId === id)?.template;
    draft = template ? {
      ...createBlankTemplate(),
      ...structuredClone(template)
    } : createBlankTemplate();
  }
  function saveTemplate() {
    if (!draft) return;
    const libraryId = draftId ?? uuid();
    const entry = {
      libraryId,
      template: draft
    };
    library = draftId ? library.map(item => item.libraryId === libraryId ? entry : item) : [...library, entry];
    draft = null;
  }
  function deleteTemplate() {
    library = library.filter(item => item.libraryId !== draftId);
    draft = null;
  }
  function editDevice(device, changes) {
    if (device === draft) draft = {
      ...device,
      ...changes
    };else if (selection.node) model?.updateNode(selection.node, changes);
  }
  function editPort(device, port, changes) {
    editDevice(device, {
      ports: device.ports.map(item => item.id === port.id ? {
        ...item,
        ...changes
      } : item)
    });
  }
  function addPort(device, direction = 'input') {
    editDevice(device, {
      ports: [...device.ports, {
        id: uuid(),
        label: 'New port',
        direction
      }]
    });
  }
  function removePort(device, port) {
    const node = selection.node;
    if (device !== draft && node) model.removePort(node, port.id);
    editDevice(device, {
      ports: device.ports.filter(item => item.id !== port.id)
    });
  }
  function portsFor(device, direction) {
    return device.ports.filter(port => port.direction === direction);
  }
  function onPortTabKey(event) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 'input' : event.key === 'End' ? 'output' : activePortTab === 'input' ? 'output' : 'input';
    activePortTab = next;
    const tabList = event.currentTarget;
    tabList.querySelector('#port-tab-' + next)?.focus();
  }
  function movePort(device, port, offset, direction) {
    const ports = [...device.ports];
    const visible = direction ? portsFor(device, direction) : ports;
    const index = ports.indexOf(port);
    const neighbor = visible[visible.indexOf(port) + offset];
    const other = ports.indexOf(neighbor);
    if (other < 0 || other >= ports.length) return;
    [ports[index], ports[other]] = [ports[other], ports[index]];
    editDevice(device, {
      ports
    });
  }
  function toggleTheme() {
    dark = !dark;
    localStorage.setItem('av-schematic-theme', dark ? 'light' : 'dark');
  }
  function downloadDxf() {
    if (!surface.current) return;
    const measure = document.createElement('canvas').getContext('2d');
    const zoom = surface.current.getZoom();
    const {
      dxf,
      warnings
    } = new Exporter(surface.current).exportDxf({
      units: 'mm',
      scale: 0.3,
      renderVertex: vertex => {
        if (vertex.kind !== 'node') return undefined;
        const data = vertex.data;
        const {
          width,
          height
        } = vertex.bounds;
        const deviceRect = vertex.element.getBoundingClientRect();
        const artwork = [];
        const outline = (x, y, w, h) => {
          artwork.push({
            type: 'polyline',
            closed: true,
            points: [{
              x,
              y
            }, {
              x: x + w,
              y
            }, {
              x: x + w,
              y: y + h
            }, {
              x,
              y: y + h
            }]
          });
        };
        outline(0, 0, width, height);
        artwork.push({
          type: 'text',
          position: {
            x: 8,
            y: 19
          },
          height: 14,
          text: data.deviceId
        }, {
          type: 'text',
          position: {
            x: 8,
            y: 35
          },
          height: 12,
          text: [data.manufacturer, data.model].join(' ')
        });
        for (const port of vertex.ports) {
          const details = data.ports.find(item => item.id === port.id);
          if (!details) continue;
          outline(port.x, port.y, port.width, port.height);
          const output = details.direction === 'output';
          const jack = vertex.element.querySelector(`[data-vjs-port="${CSS.escape(port.id)}"]`);
          const label = jack?.nextElementSibling;
          const type = label?.querySelector('small');
          const labelRect = label?.getBoundingClientRect();
          const x = labelRect ? ((output ? labelRect.right : labelRect.left) - deviceRect.left) / zoom : output ? port.x - 6 : port.x + port.width + 6;
          const align = output ? 'end' : 'start';
          // CAD TEXT height measures capitals, while CSS font-size measures the em.
          const textGeometry = (element, fallbackSize, fallbackY) => {
            const node = element?.firstChild;
            if (!element || node?.nodeType !== globalThis.Node.TEXT_NODE || !measure) {
              return {
                height: fallbackSize * 0.72,
                baseline: fallbackY
              };
            }
            const style = getComputedStyle(element);
            measure.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
            const metrics = measure.measureText('H');
            const range = document.createRange();
            range.selectNodeContents(node);
            const rect = range.getBoundingClientRect();
            const baseline = (rect.top + rect.height / 2 - deviceRect.top) / zoom + (metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2;
            return {
              height: metrics.actualBoundingBoxAscent || fallbackSize * 0.72,
              baseline
            };
          };
          const name = textGeometry(label, 11, port.y + 5);
          const connector = textGeometry(type, 10, port.y + 17);
          const connectorBaseline = Math.max(connector.baseline, name.baseline + connector.height + 2);
          artwork.push({
            type: 'text',
            position: {
              x,
              y: name.baseline
            },
            height: name.height,
            text: details.label,
            align
          }, {
            type: 'text',
            position: {
              x,
              y: connectorBaseline
            },
            height: connector.height,
            text: details.connectorType ?? '',
            align
          });
        }
        return artwork;
      }
    });
    if (warnings.length) console.warn('DXF export warnings', warnings);
    const url = URL.createObjectURL(new Blob([dxf], {
      type: 'application/dxf'
    }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'av-schematic.dxf';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return {
    get value() {
      return ({
        libraryOpen: libraryOpen,
        setLibraryOpen,
        propertiesOpen: propertiesOpen,
        setPropertiesOpen,
        dark: dark,
        toggleTheme,
        query: query,
        setQuery,
        searchQuery: searchQuery,
        filteredLibrary: filterLibrary(searchQuery),
        draft: draft,
        draftId: draftId,
        editTemplate,
        saveTemplate,
        deleteTemplate,
        discardTemplate: () => draft = null,
        libraryGroups: libraryGroups,
        setCategoryOpen,
        isCategoryOpen: key => !collapsedCategories.has(key),
        paletteData,
        selectedDevice: selection.device,
        selectedCable: selection.cable,
        editDevice,
        deleteDevice,
        editCable,
        deleteCable,
        resetRouting,
        editPort,
        addPort,
        movePort,
        removePort,
        portsFor,
        onPortTabKey,
        activePortTab: activePortTab,
        setActivePortTab,
        portTabs: ['input', 'output'],
        deviceTypes: DEVICE_TYPES,
        connectors: CONNECTOR_TYPES,
        signalTypes: SIGNAL_TYPES,
        downloadDxf
      });
    }
  };
}
