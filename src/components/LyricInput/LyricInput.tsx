import { lyrics } from "@/models";
import { Button } from "../ui/button";
import { ButtonGroup } from "../ui/button-group";
import { Card, CardContent, CardHeader } from "../ui/card";
import { Textarea } from "../ui/textarea";
import { copyToClipboard, readFromClipboard } from "@/lib/utils";
import CreditLine from "../Credit/CreditLine";
import FetchLyricsDialog from "../FetchLyrics/FetchLyricsDialog";

export default function LyricInput() {
    const lyricsText = lyrics.use((s) => s.text);
    const uploadedFile = lyrics.use((l) => l.uploadedFile);
    const credit = lyrics.use((l) => l.credit);


    const applyPastedContent = (content: string) => {
        if (uploadedFile) lyrics.unload();
        const res = lyrics.onPasted(content);
        if (!res) onLyricsChange(content);
    };

    const pasteFromClipboard = async () => {
        const content = await readFromClipboard();
        applyPastedContent(content);
    };

    const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
        e.preventDefault();
        applyPastedContent(e.clipboardData.getData("text/plain"));
    };

    const onLyricsChange = (text: string) => lyrics.setText(text);
    const disableButtons = lyricsText.trim().length == 0;

    return(
        <Card className="w-86 rounded-sm bg-card border border-border shadow-none h-95 gap-y-2">
            <CardHeader className="flex justify-between items-center">
                <ButtonGroup className="rounded-sm">
                    <Button onClick={pasteFromClipboard} className="text-xs font-medium rounded-sm" variant="secondary">
                        Paste
                    </Button>
                    <Button disabled={disableButtons} onClick={() => copyToClipboard(lyricsText)} className="text-xs font-medium rounded-sm" variant="secondary">
                        Copy
                    </Button>
                    <Button disabled={disableButtons} onClick={() => {if(uploadedFile) lyrics.unload(); onLyricsChange('')}} className="text-xs font-medium rounded-sm" variant="destructive">
                        Clear
                    </Button>
                </ButtonGroup>
                <ButtonGroup>
                    <FetchLyricsDialog
                        trigger={<Button className="text-xs font-medium rounded-sm" variant="default">Fetch Lyrics</Button>}
                    />
                </ButtonGroup>
            </CardHeader>
            <CardContent>
                <Textarea
                    onPaste={handlePaste}
                    onChange={(e) => onLyricsChange(e.target.value)}
                    value={lyricsText}
                    className={`rounded-sm ${credit ? "h-72" : "h-78"}`}
                    placeholder="Enter Your Lyrics Here"
                />
                {credit && <CreditLine credit={credit} className="mt-1.5" />}
            </CardContent>
        </Card>   
    )
}