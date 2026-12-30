<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import { cn } from "$lib/cn";

	let { class: className, ref = $bindable(null), children, ...restProps }: HTMLAttributes<HTMLElement> & { class?: string; ref?: HTMLElement | null; children?: Snippet } = $props();
</script>

<tbody bind:this={ref} data-slot="table-body" class={cn("[&_tr:last-child]:border-0", className)} {...restProps}>
	{@render children?.()}
</tbody>
