<script lang="ts">
	import type { Snippet } from "svelte";
	import { Dialog as SheetPrimitive } from "bits-ui";
	import { cn } from "$lib/cn";

	let {
		class: className,
		ref = $bindable(null),
		children,
		...restProps
	}: SheetPrimitive.TitleProps & { class?: string; ref?: HTMLElement | null; children?: Snippet } = $props();
</script>

<SheetPrimitive.Title
	bind:ref
	data-slot="sheet-title"
	class={cn("text-foreground text-sm font-semibold", className)}
	{...restProps}
>
	{@render children?.()}
</SheetPrimitive.Title>
