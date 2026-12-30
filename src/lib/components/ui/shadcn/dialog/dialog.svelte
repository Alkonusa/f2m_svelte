<script lang="ts">
	import type { Snippet } from "svelte";
	import { Dialog as DialogPrimitive } from "bits-ui";

	let {
		open = $bindable(false),
		children,
		...restProps
	}: Omit<DialogPrimitive.RootProps, "open"> & {
		open?: boolean;
		children?: Snippet;
	} = $props();
</script>

<DialogPrimitive.Root bind:open {...restProps}>
	{@render children?.()}
</DialogPrimitive.Root>
