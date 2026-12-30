import { Icon } from "@/components/icons/Icon";
import { LinkButton } from "@/components/ui/link-button";

export function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center gap-y-10 bg-page px-5 py-12 animate-in fade-in slide-in-from-bottom-2 duration-300 ease-out">
      <div className="space-y-4">
        <Icon name="laptop-issue" className="size-12" />
        <p className="font-mono text-sm text-muted-foreground line-through">[00:00.000] This line was never recorded</p>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Line not found</h1>
        <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
          There is nothing at this address. Check the link, or start a new sync.
        </p>
      </div>
      <LinkButton href="/" size="lg">
        <Icon name="home" className="size-4" />
        Back to LRC Generator
      </LinkButton>
    </main>
  );
}
