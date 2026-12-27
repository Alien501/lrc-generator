import { useEffect, useRef } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { lyrics, song, ui } from "@/models";
import { Button } from "../ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { Input } from "../ui/input";

/** Everything that can be done to the active line, by name. All of it can be undone. */
export default function EditLineMenu() {
  const index = lyrics.use((l) => l.activeLine);
  const line = lyrics.use((l) => l.lines[l.activeLine]);
  const timed = line?.words.some((w) => w.time != null) ?? false;

  const resync = () => {
    const start = line?.words[0]?.time;
    if (start != null) song.seek(start);
    lyrics.resetWordByWord();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="sm" className="rounded-sm" />}>
        <Icon name="edit" /> Edit line
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56 rounded-sm">
        <Item icon="edit" disabled={!line} onClick={() => ui.openModal("Edit text", <LineText index={index} />)}>
          Edit text…
        </Item>
        <Item icon="restart-line" disabled={!timed} onClick={resync}>
          Sync this line again
        </Item>
        <DropdownMenuSeparator />
        <Item icon="music-note" onClick={() => lyrics.upsertLine(index, "♪", "insert")}>
          Add instrumental below
        </Item>
        <Item icon="line-add" onClick={() => lyrics.upsertLine(index, "", "insert")}>
          Add pause below
        </Item>
        <Item icon="duplicate" disabled={!line} onClick={() => lyrics.upsertLine(index, "", "duplicate")}>
          Duplicate line
        </Item>
        <DropdownMenuSeparator />
        <Item icon="line-remove" disabled={!line} onClick={() => lyrics.upsertLine(index, "", "remove")}>
          Delete line
        </Item>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Item({ icon, children, ...props }: { icon: IconName; children: React.ReactNode; disabled?: boolean; onClick: () => void }) {
  return (
    <DropdownMenuItem {...props}>
      <Icon name={icon} /> {children}
    </DropdownMenuItem>
  );
}

function LineText({ index }: { index: number }) {
  const text = lyrics.use((l) => l.lines[index]?.text ?? "");
  const box = useRef<HTMLInputElement>(null);

  // After the menu has handed focus back to its button.
  useEffect(() => {
    const timer = setTimeout(() => box.current?.focus(), 50);
    return () => {
      clearTimeout(timer);
      lyrics.setEditCardIndex(null);
    };
  }, []);

  return (
    <form
      className="flex gap-x-2 p-2"
      onSubmit={(e) => {
        e.preventDefault();
        ui.closeModal();
      }}
    >
      <Input ref={box} className="rounded-sm" value={text} aria-label="Line text" onChange={(e) => lyrics.renameLine(index, e.target.value)} />
      <Button type="submit" className="rounded-sm">Done</Button>
    </form>
  );
}
