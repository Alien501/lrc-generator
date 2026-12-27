import { isBackgroundLine, lyrics, ui } from "@/models";
import { Icon } from "@/components/icons/Icon";
import { Button } from "../ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { Input } from "../ui/input";

const NO_SINGER = "none";

/** Who sings the active line, and whether it is a background vocal. TTML export writes these as agents. */
export default function VoiceMenu() {
  const index = lyrics.use((l) => l.activeLine);
  const line = lyrics.use((l) => l.lines[l.activeLine]);
  const singers = lyrics.use((l) => l.singers);
  const singer = singers.find((s) => s.id === line?.singer);
  const background = line ? isBackgroundLine(line) : false;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={!line}
        render={<Button variant="ghost" size="sm" className="rounded-sm" title="Who sings this line" />}
      >
        <Icon name="mic" />
        {singer?.name ?? "Singer"}
        {background && " · Background"}
      </DropdownMenuTrigger>
      <DropdownMenuContent className="rounded-sm">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Voice</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={line?.singer ?? NO_SINGER}
            onValueChange={(id: string) => lyrics.tagSinger(index, id === NO_SINGER ? undefined : id)}
          >
            <DropdownMenuRadioItem value={NO_SINGER}>No singer</DropdownMenuRadioItem>
            {singers.map((s) => (
              <DropdownMenuRadioItem key={s.id} value={s.id}>
                {s.name}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem checked={background} onCheckedChange={() => lyrics.toggleBackground(index)}>
          Background vocal
        </DropdownMenuCheckboxItem>
        <DropdownMenuItem onClick={() => ui.openModal("Rename singers", <RenameSingers />)}>
          Rename singers…
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function RenameSingers() {
  const singers = lyrics.use((l) => l.singers);
  return (
    <div className="space-y-2 p-2">
      {singers.map((s) => (
        <Input
          key={s.id}
          className="rounded-sm"
          value={s.name}
          aria-label={`Name for ${s.id}`}
          onChange={(e) => lyrics.renameSinger(s.id, e.target.value)}
        />
      ))}
    </div>
  );
}
