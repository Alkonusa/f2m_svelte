<script lang="ts">
	import type { Snippet } from "svelte";
	import { Select as SelectPrimitive } from "bits-ui";

	let { ref = $bindable(null), children, ...restProps }: SelectPrimitive.GroupProps & { ref?: HTMLElement | null; children?: Snippet } = $props();
</script>

<SelectPrimitive.Group bind:ref data-slot="select-group" {...restProps}>
	{@render children?.()}
</SelectPrimitive.Group>
