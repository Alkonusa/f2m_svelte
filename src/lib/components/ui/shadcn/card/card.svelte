<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import { cn } from "$lib/cn";

	let {
		class: className,
		ref = $bindable(null),
		children,
		...restProps
	}: HTMLAttributes<HTMLDivElement> & { class?: string; ref?: HTMLDivElement | null; children?: Snippet } = $props();
</script>

<div
	bind:this={ref}
	data-slot="card"
	class={cn("bg-card text-card-foreground flex flex-col gap-5 rounded-xl border py-5 shadow-sm", className)}
	{...restProps}
>
	{@render children?.()}
</div>
