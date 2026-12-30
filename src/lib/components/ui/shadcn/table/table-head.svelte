<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLThAttributes } from "svelte/elements";
	import { cn } from "$lib/cn";

	let { class: className, ref = $bindable(null), children, ...restProps }: HTMLThAttributes & { class?: string; ref?: HTMLTableCellElement | null; children?: Snippet } = $props();
</script>

<th
	bind:this={ref}
	data-slot="table-head"
	class={cn("text-foreground h-10 px-2 text-left align-middle font-semibold whitespace-nowrap [&:has([role=checkbox])]:pr-0", className)}
	{...restProps}
>
	{@render children?.()}
</th>
