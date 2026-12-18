/** Drawer navigation for phones. */
import { Dialog } from "@/components/ui/dialog";
import { NavList } from "@/layouts/Sidebar";
import { useUiStore } from "@/store/ui-store";

export function MobileNavigation() {
  const open = useUiStore((s) => s.mobileNavOpen);
  const setOpen = useUiStore((s) => s.setMobileNavOpen);
  return (
    <Dialog open={open} onOpenChange={setOpen} title="Navigation" side="left">
      <nav aria-label="Main">
        <NavList collapsed={false} onNavigate={() => setOpen(false)} />
      </nav>
    </Dialog>
  );
}
