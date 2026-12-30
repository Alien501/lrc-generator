/** A hidden file input, opened through `inputRef`. Picking the same file twice still counts. */
export function FileInput({
  inputRef,
  id,
  accept,
  onFile,
}: {
  inputRef: React.RefObject<HTMLInputElement>;
  id: string;
  accept: string;
  onFile: (file: File) => void;
}) {
  return (
    <input
      ref={inputRef}
      id={id}
      type="file"
      accept={accept}
      className="hidden"
      onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (file) onFile(file);
      }}
    />
  );
}
