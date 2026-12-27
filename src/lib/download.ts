export const downloadText = (content: string, fileName: string, type = "text/plain;charset=utf-8") =>
  downloadBlob(new Blob([content], { type }), fileName);

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
