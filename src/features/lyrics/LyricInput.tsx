import { useRef } from "react";
import { lyrics } from "@/models";
import { Icon } from "@/components/icons/Icon";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { copyToClipboard, readFromClipboard } from "@/lib/utils";
import { CreditLine } from "@/features/lyrics/CreditLine";
import { FetchLyricsDialog } from "@/features/fetch/FetchLyricsDialog";

export function LyricInput() {
  const lyricsText = lyrics.use((s) => s.text);
  const uploadedFile = lyrics.use((l) => l.uploadedFile);
  const credit = lyrics.use((l) => l.credit);
  const file = useRef<HTMLInputElement>(null);

  const applyPastedContent = (content: string) => {
    if (uploadedFile) lyrics.unload();
    const res = lyrics.onPasted(content);
    if (!res) lyrics.setText(content);
  };

  const pasteFromClipboard = async () => applyPastedContent(await readFromClipboard());

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    e.preventDefault();
    applyPastedContent(e.clipboardData.getData("text/plain"));
  };

  const empty = lyricsText.trim().length == 0;

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-y-2">
      <div className="-ml-2.5 flex items-center">
        <Button size="sm" variant="ghost" className="px-2.5" onClick={pasteFromClipboard}>
          Paste
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="px-2.5"
          disabled={empty}
          onClick={() => copyToClipboard(lyricsText)}
        >
          Copy
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="px-2.5"
          disabled={empty}
          onClick={() => {
            if (uploadedFile) lyrics.unload();
            lyrics.setText("");
          }}
        >
          Clear
        </Button>
        <Button size="sm" variant="ghost" className="px-2.5" onClick={() => file.current?.click()}>
          <span>
            Open<span className="hidden sm:inline"> file</span>
          </span>
        </Button>
        <input
          ref={file}
          id="upload-lrc"
          type="file"
          accept=".lrc,.ttml,.xml,.txt"
          className="hidden"
          onChange={(e) => {
            const picked = e.target.files?.[0];
            e.target.value = "";
            if (picked) lyrics.load(picked);
          }}
        />
        <div className="ml-auto">
          <FetchLyricsDialog
            trigger={
              <Button size="sm" variant="secondary">
                <Icon name="search" className="size-4" />
                <span>
                  Fetch<span className="hidden min-[380px]:inline"> lyrics</span>
                </span>
              </Button>
            }
          />
        </div>
      </div>
      <Textarea
        dir="auto"
        onPaste={handlePaste}
        onChange={(e) => lyrics.setText(e.target.value)}
        value={lyricsText}
        className="min-h-32 flex-1 overflow-y-auto [field-sizing:fixed]"
        placeholder="Paste or type the lyrics, one line each"
      />
      {credit && <CreditLine credit={credit} className="px-1" />}
    </section>
  );
}
