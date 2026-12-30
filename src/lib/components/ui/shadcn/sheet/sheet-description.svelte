<script lang="ts">
	import type { Snippet } from "svelte";
	import { Dialog as SheetPrimitive } from "bits-ui";
	import { cn } from "$lib/cn";

	let {
		class: className,
		ref = $bindable(null),
		children,
		...restProps
	}: SheetPrimitive.DescriptionProps & { class?: string; ref?: HTMLElement | null; children?: Snippet } = $props();
</script>

<SheetPrimitive.Description
	bind:ref
	data-slot="sheet-description"
	class={cn("text-muted-foreground text-sm", className)}
	{...restProps}
>
	{@render children?.()}
</SheetPrimitive.Description>
