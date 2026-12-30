import { DropdownMenu as DropdownMenuPrimitive } from "bits-ui";
import DropdownMenuContent from "./dropdown-menu-content.svelte";
import DropdownMenuItem from "./dropdown-menu-item.svelte";
import DropdownMenuLabel from "./dropdown-menu-label.svelte";

const DropdownMenu = DropdownMenuPrimitive.Root;
const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;
const DropdownMenuGroup = DropdownMenuPrimitive.Group;
const DropdownMenuSeparator = DropdownMenuPrimitive.Separator;

export {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
	//
	DropdownMenu as Root,
	DropdownMenuContent as Content,
	DropdownMenuGroup as Group,
	DropdownMenuItem as Item,
	DropdownMenuLabel as Label,
	DropdownMenuSeparator as Separator,
	DropdownMenuTrigger as Trigger,
};
