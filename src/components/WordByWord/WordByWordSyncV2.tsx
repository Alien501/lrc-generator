import { useEffect } from "react";
import { Icon } from "@/components/icons/Icon";
import { groupsOf, lyrics, song, wordSpans, type Line } from "@/models";
import SyncLayout from "../Layout/syncLayout";
import MusicBarV2 from "../MusicBar/MusicBarV2";
import TopBarV2 from "../TopBar/TopBarV2";
import { Card, CardContent } from "../ui/card";
import { Button } from "../ui/button";
import { WordByWordControl } from "../SyncControls/SyncControls";
import { useNavigate } from "react-router-dom";
import CreditLine from "../Credit/CreditLine";

// TODO - Position Tracker in position when the sync is already present: DUCk

export default function WordByWordSyncV2() {
    useEffect(() => lyrics.setMode("word"), []);

    return(
        <SyncLayout
            topBar={
                <TopBarV2 />
            }
            bottomBar={<MusicBarV2 control={<WordByWordControl />} />}
            mainContent={ <WordByWordLyricContainer /> }
        />
    )
}

function WordByWordLyricContainer() {
    const lines = lyrics.use((l) => l.lines);
    const activeLine = lyrics.use((l) => l.activeLine);
    const tracker = lyrics.use((l) => l.tracker);
    const credit = lyrics.use((l) => l.credit);
    const navigate = useNavigate();
    
    useEffect(() => {
        if(lines.length === 0) navigate('/');
    }, []);

    const mainLine = lines[activeLine];
    if (!mainLine) return null;

    const moveLine = (number: number) => {
        if(lines.length == 0) return;
        const clamped = Math.max(0, Math.min(activeLine + number, lines.length - 1))
        const currentLine = lines[clamped];
        // Means synced
        if(currentLine.words.length !== 0 && currentLine.words[0].time !== null) {
            song.seek(currentLine.words[0].time);
        }
        lyrics.goToLine(activeLine + number);
    }

    return(
        <div className="relative h-full flex items-center justify-center">
            <div className="w-[320px] space-y-2 -mt-20">
                <p className="text-lg font-bold text-muted-foreground/50 min-h-7 px-4">{lines[activeLine - 1]?.text}</p>
                <Card className="py-0 px-1 rounded-sm shadow-xs">
                    <CardContent>
                        <Button
                            className="w-full rounded-xs" variant="ghost"
                            disabled={activeLine === 0}
                            onClick={() => moveLine(-1)}
                        >
                            <Icon name="chevron-up" className="size-6" />
                        </Button>
                        <TrackedLine line={mainLine} tracker={tracker} />
                        <Button
                            className="w-full rounded-xs" variant="ghost"
                            disabled={activeLine === lines.length - 1}
                            onClick={() => moveLine(+1)}
                        >
                            <Icon name="chevron-down" className="size-6" />
                        </Button>
                    </CardContent>
                </Card>
                <p className="text-lg font-bold text-muted-foreground/50 min-h-7 px-4">{lines[activeLine + 1]?.text}</p>
                {credit && <CreditLine credit={credit} className="px-4 text-center" />}
            </div>
        </div>
    )
}

// Each word fills left-to-right as the tracker passes over it; a word that has been left stays filled.
// Syllables of one word sit together, and background vocals are smaller and italic.
function TrackedLine({ line, tracker }: { line: Line; tracker: number }) {
    const spans = wordSpans(line.words);

    const fillOf = (i: number) => {
        const word = line.words[i];
        if (word.end !== null) return 100;
        if (word.time === null) return 0;
        const { start, end } = spans[i];
        return Math.min(Math.max((tracker - start) / Math.max(end - start, 1), 0), 1) * 100;
    };

    return (
        <p className="text-xl font-extrabold py-2 flex flex-wrap gap-x-1.5">
            {groupsOf(line.words).map((group) => (
                <span key={group[0]} className="inline-flex">
                    {group.map((i) => {
                        const word = line.words[i];
                        const fill = fillOf(i);
                        return (
                            <span
                                key={i}
                                onClick={() => word.time != null && song.seek(word.time)}
                                className={`relative hover:cursor-pointer hover:bg-muted ${word.background ? "text-base italic" : ""}`}
                            >
                                <span
                                    className="bg-clip-text text-transparent relative z-1 leading-relaxed"
                                    style={{ backgroundImage: `linear-gradient(to right, var(--foreground) ${fill}%, var(--muted-foreground) ${fill}%)` }}
                                >
                                    <span
                                        style={{ left: `${fill}%` }}
                                        className={`h-6.5 w-0.75 rounded-sm absolute z-5 top-1/2 -translate-1/2 ${fill % 100 === 0 ? "bg-transparent" : "bg-foreground"}`}
                                    />
                                    {word.text}
                                </span>
                            </span>
                        );
                    })}
                </span>
            ))}
        </p>
    );
}
