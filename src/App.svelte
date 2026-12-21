<script>
  import { SurfaceProvider } from '@visuallyjs/browser-ui-svelte';
  import Workspace from './Workspace.svelte';
  let props = $props();
</script>

<SurfaceProvider><Workspace url={props.url}></Workspace></SurfaceProvider>
