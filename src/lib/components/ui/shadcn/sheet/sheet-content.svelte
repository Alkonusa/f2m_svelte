<script lang="ts" module>
	import { tv, type VariantProps } from "tailwind-variants";

	export const sheetVariants = tv({
		base: "bg-background data-[state=open]:animate-in data-[state=closed]:animate-out fixed z-50 flex flex-col gap-4 shadow-lg transition ease-in-out data-[state=closed]:duration-300 data-[state=open]:duration-500",
		variants: {
			side: {
				top: "data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top inset-x-0 top-0 h-auto border-b",
				bottom: "data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom inset-x-0 bottom-0 h-auto border-t",
				left: "data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left inset-y-0 left-0 h-full w-3/4 border-r sm:max-w-sm",
				right: "data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right inset-y-0 right-0 h-full w-3/4 border-l sm:max-w-sm",
			},
		},
		defaultVariants: { side: "right" },
	});

	export type SheetSide = VariantProps<typeof sheetVariants>["side"];
</script>

<script lang="ts">
	import type { Snippet } from "svelte";
	import { Dialog as SheetPrimitive } from "bits-ui";
	import { X as XIcon } from '@lucide/svelte';
	import { cn } from "$lib/cn";
	import SheetOverlay from "./sheet-overlay.svelte";

	let {
		ref = $bindable(null),
		class: className,
		side = "right",
		portalProps,
		showCloseButton = true,
		children,
		...restProps
	}: SheetPrimitive.ContentProps & {
		class?: string;
		side?: SheetSide;
		portalProps?: SheetPrimitive.PortalProps;
		showCloseButton?: boolean;
		children?: Snippet;
	} = $props();
</script>

<SheetPrimitive.Portal {...portalProps}>
	<SheetOverlay />
	<SheetPrimitive.Content
		bind:ref
		data-slot="sheet-content"
		class={cn(sheetVariants({ side }), className)}
		{...restProps}
	>
		{@render children?.()}
		{#if showCloseButton}
			<SheetPrimitive.Close
				class="ring-offset-background focus:ring-ring absolute end-4 top-4 rounded-sm opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-none disabled:pointer-events-none"
			>
				<XIcon class="size-4" />
				<span class="sr-only">Tutup</span>
			</SheetPrimitive.Close>
		{/if}
	</SheetPrimitive.Content>
</SheetPrimitive.Portal>
