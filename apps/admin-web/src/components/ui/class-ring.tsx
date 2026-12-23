const size = 72;
const stroke = 7;
const radius = (size - stroke) / 2;
const length = 2 * Math.PI * radius;

/** The classes a plan has left, as a ring around the figure (345). */
export function ClassRing({
  left,
  total,
  label,
}: {
  left: number;
  total: number;
  /** Read in place of the drawing, e.g. «5 de 8 + 1». */
  label: string;
}) {
  const share = total <= 0 ? 0 : Math.min(1, left / total);
  return (
    <div
      role="img"
      aria-label={label}
      className="relative size-[72px] shrink-0 text-texto"
    >
      <svg
        width={size}
        height={size}
        fill="none"
        strokeWidth={stroke}
        aria-hidden="true"
        className="-rotate-90"
      >
        <circle cx={36} cy={36} r={radius} className="stroke-suave" />
        {share === 0 ? null : (
          <circle
            cx={36}
            cy={36}
            r={radius}
            strokeLinecap="round"
            strokeDasharray={`${length * share} ${length}`}
            className="stroke-primario"
          />
        )}
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="tipo-cifra tabular">{left}</span>
        <span className="tipo-pastilla tabular">de {total}</span>
      </span>
    </div>
  );
}
