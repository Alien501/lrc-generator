import AboutCard from "@/components/AboutCard/AboutCard";
import { Icon } from "@/components/icons/Icon";
import LyricInput from "@/components/LyricInput/LyricInput";
import OptionMenu from "@/components/OptionMenu/OptionMenu";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import SiteInfo from "@/components/SiteInfo/SiteInfo";
import { ANDROID_APP_URL } from "@/lib/seo";
import { lyrics, song } from "@/models";
import SettingsDialog from "@/components/Settings/SettingsDialog";
import { useNavigate } from "react-router-dom";

export function MainPage() {
  const hasSong = song.use((s) => s.file !== null);
  const hasLyrics = lyrics.use((l) => l.text.trim().length > 0 );
  const router = useNavigate();
  const uploadedFile = lyrics.use((l) => l.uploadedFile);
  const detectedMode = lyrics.use((l) => l.mode);

  return (
    <>
    <main className="h-dvh relative overflow-hidden flex justify-center items-center flex-col gap-y-4 bg-page">
      <Card className="absolute left-1/2 top-5 -translate-1/2 w-[95%] sm:w-[80%] h-16 bg-card border-border rounded-bl-md rounded-br-md shadow-sm">
        <CardContent className="flex flex-col justify-end">
          <div className="mt-2 flex flex-row items-center justify-between">
            <h1 className="text-lg font-semibold">LRC Generator</h1>
            <div className="flex items-center gap-x-1">
            <a
              href={ANDROID_APP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden h-8 items-center gap-1.5 rounded-sm bg-secondary px-2.5 text-xs font-semibold hover:bg-muted sm:inline-flex"
            >
              <Icon name="download" className="size-4" />
              Android app
            </a>
            <SettingsDialog
                trigger={
                  <Button className="rounded-sm" variant="secondary" size="icon-lg" title="Settings">
                    <Icon name="settings" />
                  </Button>
                }
              />
            <AboutCard
                trigger={
                  <Button className="rounded-sm" variant="secondary" size="icon-lg" title="About">
                    <Icon name="info" />
                  </Button>
                }
              />
            </div>
          </div>
        </CardContent>
      </Card>
      <div className="relative">
        <div className={`absolute z-0  left-1/2 -translate-1/2 transition-[top] duration-500 ease-in-out ${hasSong ? "top-[-12%]": "top-[40%]"}`}>
            <SongPlayer />
        </div>
        <div className="relative z-10 min-h-10 w-85 rounded-sm bg-card border border-border px-2 py-4 shadow-sm flex flex-col gap-y-4">
          <OptionMenu
            label={<Step number={1} text="Song" done={hasSong} />}
            ctaText={hasSong ? "Change song" : "Choose song"}
            variant={hasSong ? "secondary" : "default"}
            id="upload-song"
            inputType="file"
            fileType="audio/*"
            onFile={song.load}
          />
          <Separator />
          <OptionMenu
            disabled={!hasSong}
            inputType="file"
            fileType=".lrc,.ttml,.xml,.txt"
            id="upload-lrc"
            label={<Step number={2} text={hasSong ? "Lyrics: type below, or" : "Lyrics"} done={hasLyrics} />}
            ctaText="Open a file"
            variant="secondary"
            onFile={lyrics.load}
          />
          {!hasSong && (
            <>
              <Separator />
              <OptionMenu
                id="batch"
                label="Lyrics for many songs?"
                ctaText="Batch download"
                variant="secondary"
                onClick={() => router("/batch")}
              />
            </>
          )}
        </div>
      </div>
      {
        <div className={`overflow-hidden duration-300 ${hasSong? 'h-95': 'h-0'} max-h-96`}>
          <LyricInput />
        </div>
      }
      {
        <Card className={`rounded-sm bg-card border border-border shadow-xs p-2 absolute z-10 left-1/2 -translate-1/2 ease-in-out duration-300 ${hasLyrics ? 'bottom-[-20px]': '-bottom-40'}`}>
          <CardContent>
            <p className="text-sm font-medium text-center mb-2 text-muted-foreground">
              <span>3 · Sync</span>
              {
                (uploadedFile && detectedMode) ?
                  <span className="text-xs font-semibold text-green-700 dark:text-green-400"> - Detected: {detectedMode == "line"? "Line-By-Line": "Word-By-Word"}</span>
                :
                <></>
              }
            </p>
            <ButtonGroup>
              <Button onClick={() => router('/line')} className="py-4 px-8 rounded-sm">
                Line-By-Line
              </Button>
              <Button onClick={() => router('/word')} className="py-4 px-8 rounded-sm">
                Word-By-Word
              </Button>
            </ButtonGroup>
          </CardContent>
        </Card>
      }
    </main>
    <SiteInfo />
    </>
  );
}

function Step({ number, text, done }: { number: number; text: string; done: boolean }) {
  return (
    <span className="flex items-center gap-x-2">
      {done ? <Icon name="check" className="text-green-700 dark:text-green-400" /> : <span className="w-5 text-center font-bold">{number}</span>}
      {text}
    </span>
  );
}

function SongPlayer() {
  const name = song.use((s) => s.title || song.name);
  const playing = song.use((s) => s.playing);
  const songDuration = song.use((s) => s.duration);
  const progress = song.use((s) => (s.duration ? (s.position / s.duration) * 100 : 0));

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const bar = e.currentTarget;
    if(!bar) return;

    const rect = bar.getBoundingClientRect();
    const clickX = e.clientX - rect.left;

    const percent = Math.min(Math.max(clickX/rect.width, 0), 1);
    song.seek(percent * songDuration);
  }

  return (
    <div className="w-80 bg-muted/50 border border-border rounded-sm p-2 flex items-center gap-x-2 pb-8">
      <Button variant="ghost" onClick={song.toggle}>
        <Icon name={playing ? "pause" : "play"} className="size-7" />
      </Button>
      <div className="flex flex-col gap-y-2 w-65">
        <div className="w-full overflow-hidden mask-[linear-gradient(to_right,black_75%,transparent)] animate-in">
            <p className="text-xs font-medium text-nowrap">{name || "Song name..."}</p>
        </div>
        <Progress onClick={handleSeek} className="hover:scale-y-150 duration-150 *:data-[slot=progress-track]:bg-muted" value={progress} />
      </div>
    </div>
  );
}
