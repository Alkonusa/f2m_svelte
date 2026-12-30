<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import { cn } from "$lib/cn";

	let { class: className, ref = $bindable(null), children, ...restProps }: HTMLAttributes<HTMLTableRowElement> & { class?: string; ref?: HTMLTableRowElement | null; children?: Snippet } = $props();
</script>

<tr
	bind:this={ref}
	data-slot="table-row"
	class={cn("hover:bg-muted/50 data-[state=selected]:bg-muted border-b transition-colors", className)}
	{...restProps}
>
	{@render children?.()}
</tr>
