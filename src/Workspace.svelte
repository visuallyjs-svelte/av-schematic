<script>
  import {
    SurfaceComponent,
    PaletteComponent,
    ControlsComponent,
    GridBackgroundComponent,
    MiniviewComponent,
  } from '@visuallyjs/browser-ui-svelte';
  import { grid, modelOptions, surfaceOptions, useEditor } from './editor.svelte.js';
  let props = $props();
  const editor = useEditor(props.url);
</script>

{#snippet libraryItem(item, segments)}
  <button
    class={['vjs-avs-library-item', editor.value.dark && 'dark'].filter(Boolean).join(' ')}
    type="button"
    data-vjs-type="device"
    data-library-id={item.libraryId}
    onclick={() => {
      editor.value.editTemplate(item.libraryId);
    }}
  >
    <span class="vjs-avs-library-item-text">
      <strong>
        {#if segments}{#each segments as segment, index}{#if segment.match}<mark>
                {segment.text}
              </mark>{:else}<span>{segment.text}</span>{/if}{/each}{:else}{item.template.manufacturer}
          {item.template.model}{/if}
      </strong>
      <small>{item.template.category}</small>
    </span>
    <svg class="icon drag-grip" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <circle cx="6" cy="4.5" r="1"></circle>
      <circle cx="10" cy="4.5" r="1"></circle>
      <circle cx="6" cy="8" r="1"></circle>
      <circle cx="10" cy="8" r="1"></circle>
      <circle cx="6" cy="11.5" r="1"></circle>
      <circle cx="10" cy="11.5" r="1"></circle>
    </svg>
  </button>
{/snippet}
{#snippet deviceForm(item, template)}
  <div class="field-group">
    {#if !template}<label>
        Device ID
        <input
          value={item.deviceId ?? ''}
          oninput={(event) => {
            editor.value.editDevice(item, {
              deviceId: event.currentTarget.value,
            });
          }}
        />
      </label>{/if}
    <label>
      Manufacturer
      <input
        value={item.manufacturer ?? ''}
        oninput={(event) => {
          editor.value.editDevice(item, {
            manufacturer: event.currentTarget.value,
          });
        }}
      />
    </label>
    <label>
      Model
      <input
        value={item.model ?? ''}
        oninput={(event) => {
          editor.value.editDevice(item, {
            model: event.currentTarget.value,
          });
        }}
      />
    </label>
    <label>
      Category
      <input
        list="device-categories"
        value={item.category ?? ''}
        oninput={(event) => {
          editor.value.editDevice(item, {
            category: event.currentTarget.value,
          });
        }}
      />
    </label>
    {#if !template}<label>
        Location
        <input
          value={item.location ?? ''}
          oninput={(event) => {
            editor.value.editDevice(item, {
              location: event.currentTarget.value,
            });
          }}
        />
      </label>{/if}
  </div>
  <h3 class="section-heading">Ports</h3>
  {#if template}{@render portList(item, item.ports)}
    <button
      class="btn-full"
      type="button"
      onclick={() => {
        editor.value.addPort(item);
      }}
    >
      <svg
        class="icon"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-linecap="round"
        aria-hidden="true"
      >
        <path d="M8 3.5v9M3.5 8h9"></path>
      </svg>
      Add port
    </button>{:else}<div
      class="port-tabs"
      role="tablist"
      aria-label="Port direction"
      onkeydown={(event) => {
        editor.value.onPortTabKey(event);
      }}
    >
      {#each editor.value.portTabs as direction}<button
          type="button"
          role="tab"
          id={'port-tab-' + direction}
          aria-selected={editor.value.activePortTab === direction}
          tabIndex={editor.value.activePortTab === direction ? 0 : -1}
          onclick={() => {
            editor.value.setActivePortTab(direction);
          }}
        >
          <span>
            {#if direction === 'input'}{'Input ports'}{:else}{'Output ports'}{/if}
          </span>
          <span class="tab-count">{editor.value.portsFor(item, direction).length}</span>
        </button>{/each}
    </div>
    {#each editor.value.portTabs as direction}<div
        role="tabpanel"
        id={'port-panel-' + direction}
        aria-labelledby={'port-tab-' + direction}
        hidden={editor.value.activePortTab !== direction}
      >
        {#if editor.value.activePortTab === direction}{@render portList(
            item,
            editor.value.portsFor(item, direction),
            direction,
          )}{/if}
      </div>{/each}{/if}
{/snippet}
{#snippet portList(item, ports, direction)}
  <div class="port-cards">
    {#if ports.length}{#each ports as port, i}{@const last = i === ports.length - 1}
        <div class="port-card">
          <div class="port-row-top">
            <input
              aria-label="Port label"
              placeholder="Port label"
              value={port.label ?? ''}
              oninput={(event) => {
                editor.value.editPort(item, port, {
                  label: event.currentTarget.value,
                });
              }}
            />
            <select
              aria-label="Port direction"
              value={port.direction ?? ''}
              onchange={(event) => {
                editor.value.editPort(item, port, {
                  direction: event.currentTarget.value,
                });
              }}
            >
              <option value="input">Input</option>
              <option value="output">Output</option>
            </select>
          </div>
          <div class="port-row-bottom">
            <input
              list="connector-types"
              aria-label="Connector type"
              placeholder="Connector"
              value={port.connectorType ?? ''}
              oninput={(event) => {
                editor.value.editPort(item, port, {
                  connectorType: event.currentTarget.value,
                });
              }}
            />
            <div class="port-actions">
              <button
                class="btn-icon"
                type="button"
                aria-label="Move port up"
                title="Move up"
                disabled={i === 0}
                onclick={() => {
                  editor.value.movePort(item, port, -1, direction);
                }}
              >
                <svg
                  class="icon"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.6"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="m4 10 4-4 4 4"></path>
                </svg>
              </button>
              <button
                class="btn-icon"
                type="button"
                aria-label="Move port down"
                title="Move down"
                disabled={last}
                onclick={() => {
                  editor.value.movePort(item, port, 1, direction);
                }}
              >
                <svg
                  class="icon"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.6"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="m4 6 4 4 4-4"></path>
                </svg>
              </button>
              <button
                class="btn-icon btn-danger-ghost"
                type="button"
                aria-label="Remove port"
                title="Remove port"
                onclick={() => {
                  editor.value.removePort(item, port);
                }}
              >
                <svg
                  class="icon"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path
                    d="M2.5 4.5h11M6 4.5V3a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5M4.5 4.5l.7 8.5a1 1 0 0 0 1 .9h3.6a1 1 0 0 0 1-.9l.7-8.5"
                  ></path>
                </svg>
              </button>
            </div>
          </div>
        </div>{/each}{:else}<p class="empty-state">
        {#if direction}{'No ' + direction + ' ports'}{:else}{'No ports'}{/if}
      </p>{/if}
  </div>
{/snippet}
<div>
  <main class={['vjs-avs-container', editor.value.dark && 'dark'].filter(Boolean).join(' ')}>
    <header class="vjs-avs-toolbar">
      <h1>AV Schematic</h1>
      <button
        type="button"
        aria-expanded={editor.value.libraryOpen}
        onclick={() => {
          editor.value.setLibraryOpen(!editor.value.libraryOpen);
        }}
      >
        <svg
          class="icon"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <rect x="2" y="2.5" width="12" height="11" rx="1.5"></rect>
          <path d="M6 2.5v11"></path>
        </svg>
        Library
      </button>
      <button
        type="button"
        aria-expanded={editor.value.propertiesOpen}
        onclick={() => {
          editor.value.setPropertiesOpen(!editor.value.propertiesOpen);
        }}
      >
        <svg
          class="icon"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <rect x="2" y="2.5" width="12" height="11" rx="1.5"></rect>
          <path d="M10 2.5v11"></path>
        </svg>
        Properties
      </button>
      <button
        type="button"
        onclick={() => {
          editor.value.toggleTheme();
        }}
      >
        {#if editor.value.dark}<svg
            class="icon"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <circle cx="8" cy="8" r="3"></circle>
            <path
              d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1"
            ></path>
          </svg>
          Light theme{:else}<svg
            class="icon"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M13.5 9.8A5.5 5.5 0 0 1 6.2 2.5a5.5 5.5 0 1 0 7.3 7.3Z"></path>
          </svg>
          Dark theme{/if}
      </button>
      <button
        type="button"
        onclick={() => {
          editor.value.downloadDxf();
        }}
      >
        <svg
          class="icon"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path
            d="M9.5 2H4a1.5 1.5 0 0 0-1.5 1.5v9A1.5 1.5 0 0 0 4 14h8a1.5 1.5 0 0 0 1.5-1.5V6L9.5 2Z"
          ></path>
          <path d="M9.5 2v4h4"></path>
          <path d="M8 8.5v3.5m0 0-1.5-1.5M8 12l1.5-1.5"></path>
        </svg>
        Export DXF
      </button>
    </header>
    <div
      class={[
        'vjs-avs-workspace',
        !editor.value.libraryOpen && 'vjs-avs-library-closed',
        !editor.value.propertiesOpen && 'vjs-avs-properties-closed',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <aside class="vjs-avs-pane vjs-avs-library-pane" hidden={!editor.value.libraryOpen}>
        <div class="vjs-avs-pane-header">
          <h2>Device library</h2>
          <div class="search-field">
            <svg
              class="icon search-icon"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <circle cx="7" cy="7" r="4.5"></circle>
              <path d="m10.5 10.5 3 3"></path>
            </svg>
            <input
              type="search"
              placeholder="Search devices"
              aria-label="Search devices"
              value={editor.value.query ?? ''}
              oninput={(event) => {
                editor.value.setQuery(event.currentTarget.value);
              }}
            />
          </div>
          <button
            class="btn-primary btn-full"
            type="button"
            onclick={() => {
              editor.value.editTemplate();
            }}
          >
            <svg
              class="icon"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <path d="M8 3.5v9M3.5 8h9"></path>
            </svg>
            Add template
          </button>
        </div>
        <PaletteComponent
          className="vjs-avs-pane-body"
          dataGenerator={editor.value.paletteData}
          canvasDropFilter={(data) => data.type === 'device'}
          allowDropOnNode={true}
          allowDropOnEdge={false}
          allowDropOnGroup={false}
          allowRotation={false}
          autoEdgeConnect={false}
          selectAfterAdd={false}
        >
          {#if editor.value.draft}<h3 class="section-heading">
              {#if editor.value.draftId}{'Edit template'}{:else}{'New template'}{/if}
            </h3>
            {@render deviceForm(editor.value.draft, true)}{:else if editor.value.searchQuery}<div
              class="vjs-avs-library-items"
            >
              {#if editor.value.filteredLibrary.length}{#each editor.value.filteredLibrary as result}{@render libraryItem(
                    result.item,
                    result.segments,
                  )}{/each}{:else}<p class="empty-state">No matching devices</p>{/if}
            </div>{:else if editor.value.libraryGroups.length}{#each editor.value.libraryGroups as group}<details
                class="library-group"
                open={editor.value.isCategoryOpen(group.key)}
                ontoggle={(event) => editor.value.setCategoryOpen(group.key, event.currentTarget.open)}
              >
                <summary>
                  <span class="library-label">{group.label}</span>
                  <span class="library-count">{group.items.length}</span>
                </summary>
                <div class="vjs-avs-library-items">
                  {#each group.items as item}{@render libraryItem(item)}{/each}
                </div>
              </details>{/each}{:else}<p class="empty-state">No devices in library</p>{/if}
        </PaletteComponent>{#if editor.value.draft}<div class="vjs-avs-pane-footer">
            <button
              class="btn-primary"
              type="button"
              onclick={() => {
                editor.value.saveTemplate();
              }}
            >
              <svg
                class="icon"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                stroke-width="1.6"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M3.5 8.5 6.5 11.5 12.5 4.5"></path>
              </svg>
              Save
            </button>
            <button
              type="button"
              onclick={() => {
                editor.value.discardTemplate();
              }}
            >
              <svg
                class="icon"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                stroke-width="1.6"
                stroke-linecap="round"
                aria-hidden="true"
              >
                <path d="M4 4l8 8M12 4l-8 8"></path>
              </svg>
              Discard
            </button>
            {#if editor.value.draftId}<button
                class="btn-danger"
                type="button"
                aria-label="Delete template"
                title="Delete template"
                onclick={() => {
                  editor.value.deleteTemplate();
                }}
              >
                <svg
                  class="icon"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path
                    d="M2.5 4.5h11M6 4.5V3a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5M4.5 4.5l.7 8.5a1 1 0 0 0 1 .9h3.6a1 1 0 0 0 1-.9l.7-8.5"
                  ></path>
                </svg>
              </button>{/if}
          </div>{/if}
      </aside>
      <section class="vjs-avs-canvas">
        <SurfaceComponent className="avs-surface" options={surfaceOptions} {modelOptions}>
          <ControlsComponent></ControlsComponent><GridBackgroundComponent {grid}></GridBackgroundComponent>
          <div class="avs-miniview"><MiniviewComponent trackSelection={true}></MiniviewComponent></div>
        </SurfaceComponent>
      </section>
      <aside class="vjs-avs-pane vjs-avs-properties-pane" hidden={!editor.value.propertiesOpen}>
        <div class="vjs-avs-pane-header"><h2>Properties</h2></div>
        <div class="avs-inspector">
          {#if editor.value.selectedDevice || editor.value.selectedCable}<div class="vjs-avs-pane-body">
              {#if editor.value.selectedDevice}{@render deviceForm(
                  editor.value.selectedDevice,
                  false,
                )}{:else if editor.value.selectedCable}<h3 class="section-heading">Cable</h3>
                <div class="field-group">
                  <label>
                    Cable ID
                    <input
                      value={editor.value.selectedCable.cableId ?? ''}
                      oninput={(event) => {
                        editor.value.editCable({
                          cableId: event.currentTarget.value,
                        });
                      }}
                    />
                  </label>
                  <label>
                    Signal type
                    <select
                      value={editor.value.selectedCable.cableType ?? ''}
                      onchange={(event) => {
                        editor.value.editCable({
                          cableType: event.currentTarget.value || undefined,
                        });
                      }}
                    >
                      <option value="">Unspecified</option>
                      {#each editor.value.signalTypes as type}<option value={type}>{type}</option>{/each}
                    </select>
                  </label>
                </div>{/if}
            </div>
            {#if editor.value.selectedDevice}<div class="vjs-avs-pane-footer">
                <button
                  class="btn-primary"
                  type="button"
                  onclick={() => {
                    editor.value.addPort(editor.value.selectedDevice, editor.value.activePortTab);
                  }}
                >
                  <svg
                    class="icon"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.6"
                    stroke-linecap="round"
                    aria-hidden="true"
                  >
                    <path d="M8 3.5v9M3.5 8h9"></path>
                  </svg>
                  Add{editor.value.activePortTab}port
                </button>
                <button
                  class="btn-danger"
                  type="button"
                  onclick={() => {
                    editor.value.deleteDevice();
                  }}
                >
                  <svg
                    class="icon"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <path
                      d="M2.5 4.5h11M6 4.5V3a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5M4.5 4.5l.7 8.5a1 1 0 0 0 1 .9h3.6a1 1 0 0 0 1-.9l.7-8.5"
                    ></path>
                  </svg>
                  Delete device
                </button>
              </div>{:else if editor.value.selectedCable}<div class="vjs-avs-pane-footer">
                <button
                  type="button"
                  onclick={() => {
                    editor.value.resetRouting();
                  }}
                >
                  <svg
                    class="icon"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M3 7a5 5 0 1 1 1.5 3.6M3 3.5V7h3.5"></path>
                  </svg>
                  Reset routing
                </button>
                <button
                  class="btn-danger"
                  type="button"
                  onclick={() => {
                    editor.value.deleteCable();
                  }}
                >
                  <svg
                    class="icon"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <path
                      d="M2.5 4.5h11M6 4.5V3a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5M4.5 4.5l.7 8.5a1 1 0 0 0 1 .9h3.6a1 1 0 0 0 1-.9l.7-8.5"
                    ></path>
                  </svg>
                  Delete cable
                </button>
              </div>{/if}{:else}<div class="vjs-avs-pane-body">
              <p class="empty-state">
                Select a device or cable on the canvas to inspect and edit its properties.
              </p>
            </div>{/if}
        </div>
      </aside>
    </div>
  </main>
  <datalist id="device-categories">
    {#each editor.value.deviceTypes as type}<option value={type.name}></option>{/each}
  </datalist>
  <datalist id="connector-types">
    {#each editor.value.connectors as type}<option value={type}></option>{/each}
  </datalist>
</div>
