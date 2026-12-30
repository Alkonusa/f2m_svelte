<script lang="ts">
	import type { Snippet } from "svelte";
	import { Tooltip as TooltipPrimitive } from "bits-ui";

	let {
		delayDuration = 200,
		children,
		...restProps
	}: TooltipPrimitive.ProviderProps & { children?: Snippet } = $props();
</script>

<TooltipPrimitive.Provider {delayDuration} {...restProps}>
	{@render children?.()}
</TooltipPrimitive.Provider>
