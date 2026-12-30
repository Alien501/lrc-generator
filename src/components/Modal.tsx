import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ui } from "@/models";

export function Modal() {
  const modal = ui.use((s) => s.modal);

  return (
    <Dialog open={modal != null} onOpenChange={(open) => !open && ui.closeModal()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{modal?.title}</DialogTitle>
        </DialogHeader>
        {modal?.content}
      </DialogContent>
    </Dialog>
  );
}
