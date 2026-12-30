import { Icon } from "@/components/icons/Icon";
import { song } from "@/models";
import { MusicPlayer } from "@/features/player/MusicPlayer";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { KaraokePreview } from "@/features/preview/KaraokePreview";

export function PreviewDrawer({ trigger }: { trigger?: React.JSX.Element }) {
  return (
    <Drawer showSwipeHandle>
      <DrawerTrigger render={trigger ?? <Button variant="ghost" />}>
        <Icon name="preview" /> {!trigger && "Preview"}
      </DrawerTrigger>
      <DrawerContent className="max-h-dvh min-h-75 duration-300">
        <DrawerHeader>
          <DrawerTitle>Preview</DrawerTitle>
          <DrawerDescription className="truncate">{song.baseName}</DrawerDescription>
        </DrawerHeader>
        <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-2">
          <KaraokePreview />
        </div>
        <DrawerFooter className="mx-auto w-full max-w-3xl">
          <MusicPlayer />
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
