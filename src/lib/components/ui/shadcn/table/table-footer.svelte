<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import { cn } from "$lib/cn";

	let { class: className, ref = $bindable(null), children, ...restProps }: HTMLAttributes<HTMLElement> & { class?: string; ref?: HTMLElement | null; children?: Snippet } = $props();
</script>

<tfoot bind:this={ref} data-slot="table-footer" class={cn("bg-muted/50 border-t font-medium [&>tr]:last:border-b-0", className)} {...restProps}>
	{@render children?.()}
</tfoot>
