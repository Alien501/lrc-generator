import { cn } from "cn";

type SegmentedProps<T extends string> = {
  options: { value: T; label: React.ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  label?: string;
};

/** A few options in one pill, all as wide as the widest. The chosen one is filled, and the fill slides to it. */
export function Segmented<T extends string>({ options, value, onChange, className, label }: SegmentedProps<T>) {
  const index = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn("relative inline-grid auto-cols-fr grid-flow-col rounded-full bg-secondary p-1", className)}
    >
      <span
        aria-hidden
        className="absolute inset-y-1 left-1 rounded-full bg-primary transition-transform duration-250 ease-in-out"
        style={{ width: `calc((100% - 0.5rem) / ${options.length})`, transform: `translateX(${index * 100}%)` }}
      />
      {options.map((option, i) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={i === index}
          onClick={() => onChange(option.value)}
          className={cn(
            "relative rounded-full px-3.5 py-1.5 text-sm whitespace-nowrap transition-colors duration-200",
            i === index
              ? "font-semibold text-primary-foreground"
              : "font-medium text-muted-foreground hover:text-foreground",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
