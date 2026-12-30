import { Button } from "@/components/ui/button";

/** Sticks to the bottom of a batch step; hides itself when it has nothing to show. */
export function BatchFooter({ children }: { children: React.ReactNode }) {
  return (
    <footer className="border-t bg-page has-[>div>div:only-child:empty]:hidden">
      <div className="mx-auto max-w-2xl space-y-2.5 px-4 py-3 empty:hidden">{children}</div>
    </footer>
  );
}

export function BatchAction(props: React.ComponentProps<typeof Button>) {
  return <Button size="lg" className="flex-1" {...props} />;
}
