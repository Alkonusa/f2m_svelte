<script lang="ts">
	import type { Snippet } from "svelte";
	import { Label as LabelPrimitive } from "bits-ui";
	import { cn } from "$lib/cn";

	let {
		class: className,
		ref = $bindable(null),
		children,
		...restProps
	}: LabelPrimitive.RootProps & {
		class?: string;
		ref?: HTMLLabelElement | null;
		children?: Snippet;
	} = $props();
</script>

<LabelPrimitive.Root
	bind:ref
	data-slot="label"
	class={cn("flex items-center gap-2 text-sm leading-none font-medium select-none peer-disabled:cursor-not-allowed peer-disabled:opacity-50", className)}
	{...restProps}
>
	{@render children?.()}
</LabelPrimitive.Root>
