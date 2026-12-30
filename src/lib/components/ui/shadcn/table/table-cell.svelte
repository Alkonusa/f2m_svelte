<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLTdAttributes } from "svelte/elements";
	import { cn } from "$lib/cn";

	let { class: className, ref = $bindable(null), children, ...restProps }: HTMLTdAttributes & { class?: string; ref?: HTMLTableCellElement | null; children?: Snippet } = $props();
</script>

<td
	bind:this={ref}
	data-slot="table-cell"
	class={cn("p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0", className)}
	{...restProps}
>
	{@render children?.()}
</td>
