import { useRef } from "react";
import { Button } from "../ui/button";

type OptionMenuProps = {
  label: React.ReactNode;
  ctaText: string;
  variant?: "default" | "secondary";
  id: string;
  disabled?: boolean;
  inputType?: "file" | "function";
  fileType?: string;
  onClick?: () => void;
  onFile?: (file: File) => void;
};

export default function OptionMenu({
  label,
  ctaText,
  id,
  variant = "default",
  disabled=false,
  inputType = "function",
  fileType = "**/**",
  onClick,
  onFile,
}: OptionMenuProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleButtonClick = () => {
    if (inputType === "file") inputRef.current?.click();
    else onClick?.();
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // So that picking the same file again counts as a change.
    e.target.value = "";
    if (file) onFile?.(file);
  };

  return (
    <div className="flex items-center justify-between">
      <div className="text-sm font-medium text-muted-foreground">{label}</div>
      <div>
        {inputType === "file" && (
          <input
            ref={inputRef}
            onChange={handleFile}
            id={id}
            accept={fileType}
            type="file"
            className="hidden"
          />
        )}
        <Button className="rounded-sm p-3" variant={variant} disabled={disabled} onClick={handleButtonClick}>
          {ctaText}
        </Button>
      </div>
    </div>
  );
}
