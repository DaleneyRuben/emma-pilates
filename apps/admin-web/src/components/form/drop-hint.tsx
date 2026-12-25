/** What a drop zone asks for: a touch screen has no file to drag. */
export function DropHint({ mouse }: { mouse: string }) {
  return (
    <>
      <span className="pointer-coarse:hidden">{mouse}</span>
      <span className="hidden pointer-coarse:inline">Elige un archivo</span>
    </>
  );
}
