import { Icon } from "@/components/icons/Icon";
import { song } from "@/models";
import MusicPlayer from "../MusicPlayer/MusicPlayer";
import { Button } from "../ui/button";
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger } from "../ui/drawer";
import KaraokePreview from "./KaraokePreview";

/** The lyrics as a player will show them, over the sync screen. */
export default function PreviewDrawer({ trigger }: { trigger?: React.JSX.Element }) {
  return (
    <Drawer showSwipeHandle>
      <DrawerTrigger render={trigger ?? <Button variant="ghost" size="sm" className="rounded-sm" />}>
        <Icon name="preview" /> {!trigger && "Preview"}
      </DrawerTrigger>
      <DrawerContent className="max-h-dvh min-h-75 rounded-sm duration-300">
        <DrawerHeader>
          <DrawerTitle>Preview</DrawerTitle>
          <DrawerDescription className="truncate">{song.baseName}</DrawerDescription>
        </DrawerHeader>
        <div className="mx-auto w-[95%] flex-1 p-4 sm:w-[80%]">
          <KaraokePreview />
        </div>
        <DrawerFooter className="flex items-center justify-center">
          <MusicPlayer />
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
