import { Howl } from "howler";
import { readSongTags } from "@/lib/songTags";
import { Model } from "./Model";

interface SongState {
    file: File | null;
    playing: boolean;
    position: number;
    duration: number;
    playbackRate: number;
    title: string;
    artist: string;
    /** Object URL of the cover art from the file's tags. */
    coverUrl: string | null;
}

const initialState: SongState = {
    file: null,
    playing: false,
    position: 0,
    duration: 0,
    playbackRate: 1,
    title: "",
    artist: "",
    coverUrl: null,
};

export class Song extends Model<SongState> {
    private howl: Howl | null = null;
    private url: string | null = null;
    private frame = 0;
    /** Where to stop, while playing just a part. */
    private stopAt: number | null = null;

    constructor() {
        super(initialState);
    }

    get name() {
        return this.state.file?.name.trim() ?? "";
    }

    get baseName() {
        return this.state.file?.name.replace(/\.[^.]+$/, "") ?? "";
    }

    // Read straight from the player so sync stamps are exact, not one frame behind.
    get currentTime() {
        return (this.howl?.seek() as number | undefined) ?? 0;
    }

    static getFileObjectURL(file: File) {
        return URL.createObjectURL(file);
    }

    load = (file: File) => {
        this.unload();
        this.url = Song.getFileObjectURL(file);

        const howl = new Howl({
            src: [this.url],
            html5: true,
            onload: () => this.setState({ duration: howl.duration() }),
            onend: () => {
                this.stopTicking();
                this.setState({ playing: false, position: 0 });
            },
            onseek: () => this.setState({ position: this.currentTime }),
        });

        this.howl = howl;
        this.setState({ ...initialState, file, title: this.baseName });
        this.readTags(file);
    };

    private async readTags(file: File) {
        const tags = await readSongTags(file);
        if (this.state.file !== file) return;
        this.setState({
            title: tags.title || this.baseName,
            artist: tags.artist ?? "",
            coverUrl: tags.cover ? URL.createObjectURL(tags.cover) : null,
        });
    }

    play = () => {
        if (!this.howl || this.state.playing) return;
        this.howl.rate(this.state.playbackRate);
        this.howl.play();
        this.setState({ playing: true });
        this.tick();
    };

    pause = () => {
        if (!this.howl) return;
        this.howl.pause();
        this.stopAt = null;
        this.stopTicking();
        this.setState({ playing: false, position: this.currentTime });
    };

    /** Plays from `start` to `end`, to hear one word. */
    playPart = (start: number, end: number) => {
        this.seek(start);
        this.play();
        this.stopAt = end;
    };

    toggle = () => (this.state.playing ? this.pause() : this.play());

    seek = (time: number) => {
        if (!this.howl) return;
        this.stopAt = null;
        const clamped = Math.min(Math.max(time, 0), this.state.duration || time);
        this.howl.seek(clamped);
        this.setState({ position: clamped });
    };

    setPlaybackRate = (rate: number) => {
        if(!this.howl) return;
        this.setState({ playbackRate: rate });
        if(this.state.playing){
            // Easy work-around
            this.toggle();
            this.play();
        };
    }

    skip = (delta: number) => this.seek(this.currentTime + delta);

    reset = () => {
        this.unload();
        this.setState(initialState);
    };

    private tick = () => {
        if (this.stopAt != null && this.currentTime >= this.stopAt) return this.pause();
        this.setState({ position: this.currentTime });
        this.frame = requestAnimationFrame(this.tick);
    };

    private stopTicking() {
        cancelAnimationFrame(this.frame);
    }

    private unload() {
        this.stopTicking();
        this.howl?.unload();
        this.howl = null;
        if (this.url) URL.revokeObjectURL(this.url);
        this.url = null;
        if (this.state.coverUrl) URL.revokeObjectURL(this.state.coverUrl);
    }
}
