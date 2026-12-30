<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import { cn } from "$lib/cn";

	let { class: className, ref = $bindable(null), children, ...restProps }: HTMLAttributes<HTMLElement> & { class?: string; ref?: HTMLElement | null; children?: Snippet } = $props();
</script>

<thead bind:this={ref} data-slot="table-header" class={cn("[&_tr]:border-b", className)} {...restProps}>
	{@render children?.()}
</thead>
