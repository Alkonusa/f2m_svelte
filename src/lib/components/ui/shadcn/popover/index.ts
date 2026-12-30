import { Popover as PopoverPrimitive } from "bits-ui";
import PopoverContent from "./popover-content.svelte";

const Popover = PopoverPrimitive.Root;
const PopoverTrigger = PopoverPrimitive.Trigger;
const PopoverClose = PopoverPrimitive.Close;
const PopoverPortal = PopoverPrimitive.Portal;

export {
	Popover,
	PopoverClose,
	PopoverContent,
	PopoverPortal,
	PopoverTrigger,
	//
	Popover as Root,
	PopoverClose as Close,
	PopoverContent as Content,
	PopoverPortal as Portal,
	PopoverTrigger as Trigger,
};
