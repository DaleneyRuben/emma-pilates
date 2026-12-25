import {
  classDrawingName,
  type ClassDrawingName,
} from "@pilates/api-contracts";

const files: Record<ClassDrawingName, string> = {
  barre: "clase-barre",
  general1: "clase-general-1",
  general2: "clase-general-2",
  general3: "clase-general-3",
  general4: "clase-general-4",
  general5: "clase-general-5",
  mat: "clase-mat",
  prenatal: "clase-prenatal",
  reformer: "clase-reformer",
  senior: "clase-60",
};

/** A class's own drawing in its 48 px disc, the same one the apps show. */
export function ClassDrawing({ classTypeName }: { classTypeName: string }) {
  const file = `/ilustraciones/${files[classDrawingName(classTypeName)]}`;
  return (
    <img
      src={`${file}.png`}
      srcSet={`${file}@2x.png 2x, ${file}@3x.png 3x`}
      alt=""
      className="size-12 shrink-0 rounded-full bg-nata"
    />
  );
}
