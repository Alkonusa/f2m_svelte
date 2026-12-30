<script lang="ts">
	import type { Snippet } from "svelte";
	import { Popover as PopoverPrimitive } from "bits-ui";
	import { cn } from "$lib/cn";

	let {
		class: className,
		sideOffset = 4,
		align = "center",
		portalProps,
		children,
		...restProps
	}: PopoverPrimitive.ContentProps & {
		class?: string;
		portalProps?: PopoverPrimitive.PortalProps;
		children?: Snippet;
	} = $props();
</script>

<PopoverPrimitive.Portal {...portalProps}>
	<PopoverPrimitive.Content
		data-slot="popover-content"
		class={cn(
			"bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 z-50 w-72 origin-(--bits-popover-content-transform-origin) rounded-xl border p-0 shadow-lg outline-hidden",
			className
		)}
		{sideOffset}
		{align}
		{...restProps}
	>
		{@render children?.()}
	</PopoverPrimitive.Content>
</PopoverPrimitive.Portal>
