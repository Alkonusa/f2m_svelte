<script lang="ts">
	import type { Snippet } from "svelte";
	import { Select as SelectPrimitive } from "bits-ui";
	import { cn } from "$lib/cn";

	let {
		class: className,
		sideOffset = 4,
		align = "start",
		portalProps,
		children,
		...restProps
	}: SelectPrimitive.ContentProps & {
		class?: string;
		portalProps?: SelectPrimitive.PortalProps;
		children?: Snippet;
	} = $props();
</script>

<SelectPrimitive.Portal {...portalProps}>
	<SelectPrimitive.Content
		data-slot="select-content"
		class={cn(
			"bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 relative z-50 max-h-96 min-w-[8rem] origin-(--bits-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-md border shadow-md",
			className
		)}
		{sideOffset}
		{align}
		{...restProps}
	>
		<SelectPrimitive.Viewport class="p-1">{@render children?.()}</SelectPrimitive.Viewport>
	</SelectPrimitive.Content>
</SelectPrimitive.Portal>
