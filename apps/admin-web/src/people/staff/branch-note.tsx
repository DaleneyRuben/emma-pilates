/** What taking a Branch away does not do (follow-up 345). */
export function BranchNote({ trainer }: { trainer: boolean }) {
  return (
    <span className="flex flex-col gap-1.5">
      <span>
        Si sacas una sucursal, sus clases ya asignadas no se reasignan solas.
      </span>
      {trainer ? (
        <span>Cámbialas de instructora en Horario antes de guardar.</span>
      ) : null}
    </span>
  );
}
