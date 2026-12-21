<script>
  let props = $props();
  let device = $derived.by(() => props.data);
  $effect(() => {
    void device;
    const frame = requestAnimationFrame(() => {
      const element = props.ui.getRenderedElement(props.vertex);
      if (element?.isConnected) props.ui.$revalidateElement(element);
    });
    return () => cancelAnimationFrame(frame);
  });
</script>

<article class="device">
  <header>
    <strong>{device.deviceId}</strong>
    <small>{device.manufacturer} {device.model}</small>
  </header>
  {#if device.location?.trim()}<div class="device-location">{device.location}</div>{/if}
  <div class="ports">
    {#each ['input', 'output'] as direction}<div>
        {#each device.ports?.filter((port) => port.direction === direction) as port}<div
            class={direction === 'output' ? 'port-row output' : 'port-row'}
          >
            <button
              class="jack"
              type="button"
              data-vjs-source="true"
              data-vjs-target="true"
              data-vjs-port={port.id}
              data-vjs-anchor={direction === 'input' ? 'Left' : 'Right'}
              data-vjs-scope={port.connectorType || ''}
              aria-label={port.label}
            ></button>
            <span>
              {port.label}
              <small>{port.connectorType}</small>
            </span>
          </div>{/each}
      </div>{/each}
  </div>
</article>
