<script lang="ts">
	import type { Snippet } from "svelte";
	import { Dialog as DialogPrimitive } from "bits-ui";

	let {
		ref = $bindable(null),
		children,
		...restProps
	}: DialogPrimitive.CloseProps & { ref?: HTMLElement | null; children?: Snippet } = $props();
</script>

<DialogPrimitive.Close bind:ref {...restProps}>
	{@render children?.()}
</DialogPrimitive.Close>
