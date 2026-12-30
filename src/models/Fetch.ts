import { lyricsProviders, type FetchedLyrics, type LyricsResult, type ProviderId } from "@/lib/providers";
import { Model } from "@/models/Model";

type Status<T> = { state: "loading" } | { state: "done"; value: T } | { state: "failed"; error: string };

interface FetchState {
  query: string;
  results: Partial<Record<ProviderId, Status<LyricsResult[]>>>;
  open: { result: LyricsResult; lyrics: Status<FetchedLyrics> } | null;
}

const initialState: FetchState = { query: "", results: {}, open: null };

const failure = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Searches every provider at once; each fills in on its own, so a slow or failing one does not hold up the rest. */
export class Fetch extends Model<FetchState> {
  constructor() {
    super(initialState);
  }

  search = async (query: string) => {
    const text = query.trim();
    if (!text) return;
    this.setState({
      query: text,
      open: null,
      results: Object.fromEntries(lyricsProviders.map((p) => [p.id, { state: "loading" }])),
    });

    await Promise.all(
      lyricsProviders.map(async (provider) => {
        let status: Status<LyricsResult[]>;
        try {
          status = { state: "done", value: await provider.search(text) };
        } catch (e) {
          status = { state: "failed", error: failure(e) };
        }
        if (this.state.query === text) this.setState({ results: { ...this.state.results, [provider.id]: status } });
      }),
    );
  };

  open = async (result: LyricsResult) => {
    this.setState({ open: { result, lyrics: { state: "loading" } } });
    const provider = lyricsProviders.find((p) => p.id === result.provider)!;
    let lyrics: Status<FetchedLyrics>;
    try {
      lyrics = { state: "done", value: await provider.fetch(result) };
    } catch (e) {
      lyrics = { state: "failed", error: failure(e) };
    }
    if (this.state.open?.result === result) this.setState({ open: { result, lyrics } });
  };

  close = () => this.setState({ open: null });

  reset = () => this.setState(initialState);
}
