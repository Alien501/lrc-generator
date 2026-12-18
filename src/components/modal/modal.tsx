import { ui } from "@/models";
import { Icon } from "@/components/icons/Icon";

const Modal = () => {
    const modal = ui.use((s) => s.modal);
    if (!modal) return null;

    return(
        <div className="h-screen w-full overflow-hidden z-40 bg-black/50 backdrop-blur-sm fixed left-0 top-0 right-0 bottom-0 flex items-center justify-center transition-all duration-500">
            <div className="w-[300px] min-h-[100px] bg-card rounded-md shadow-sm p-1">
                <div className="h-10 flex items-center justify-between">
                    <p className="ml-2 text-lg- font-semibold">{modal.title}</p>
                    <button aria-label="Close Button" onClick={ui.closeModal} className="h-9 w-9 rounded-full hover:bg-muted flex items-center justify-center">
                        <Icon name="close" />
                    </button>
                </div>
                {modal.content}
            </div>
        </div>
    )
}

export default Modal;
