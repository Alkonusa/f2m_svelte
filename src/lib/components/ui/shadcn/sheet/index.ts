import { Dialog as SheetPrimitive } from "bits-ui";
import SheetContent from "./sheet-content.svelte";
import SheetDescription from "./sheet-description.svelte";
import SheetFooter from "./sheet-footer.svelte";
import SheetHeader from "./sheet-header.svelte";
import SheetOverlay from "./sheet-overlay.svelte";
import SheetTitle from "./sheet-title.svelte";

const Sheet = SheetPrimitive.Root;
const SheetTrigger = SheetPrimitive.Trigger;
const SheetClose = SheetPrimitive.Close;
const SheetPortal = SheetPrimitive.Portal;

export {
	Sheet,
	SheetClose,
	SheetContent,
	SheetDescription,
	SheetFooter,
	SheetHeader,
	SheetOverlay,
	SheetPortal,
	SheetTitle,
	SheetTrigger,
	//
	Sheet as Root,
	SheetClose as Close,
	SheetContent as Content,
	SheetDescription as Description,
	SheetFooter as Footer,
	SheetHeader as Header,
	SheetOverlay as Overlay,
	SheetPortal as Portal,
	SheetTitle as Title,
	SheetTrigger as Trigger,
};
