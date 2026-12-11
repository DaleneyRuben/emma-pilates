import { deviceStorage } from "@pilates/mobile-core";
import { type SetStateAction, useCallback, useEffect, useState } from "react";

import type { AttendanceOutcome } from "../ui/attendance-choice";

/** One class's unsaved marks, by booking id. */
export type RosterMarks = Record<string, AttendanceOutcome>;

/** The device key holding every class's unsaved marks, by session id. */
export const preClassMarksKey = "trainer-pre-class-marks";

let writes: Promise<void> = Promise.resolve();

async function readAll(): Promise<Record<string, RosterMarks>> {
  try {
    const stored = await deviceStorage.getItem(preClassMarksKey);
    const parsed: unknown = stored === null || stored === "" ? {} : JSON.parse(stored);
    return typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, RosterMarks>)
      : {};
  } catch {
    return {};
  }
}

/** Writes are chained, so quick taps never overwrite each other. */
function store(sessionId: string, marks: RosterMarks | undefined): Promise<void> {
  writes = writes
    .then(async () => {
      const all = await readAll();
      if (marks === undefined || Object.keys(marks).length === 0) delete all[sessionId];
      else all[sessionId] = marks;
      await deviceStorage.setItem(preClassMarksKey, JSON.stringify(all));
    })
    .catch(() => undefined);
  return writes;
}

/**
 * The Trainer's unsaved taps on one class (owner decision 1.2b, E-I07T):
 * they live on the device until attendance is saved, so marks made before
 * the class survive leaving the roster. `stored` says the class came back
 * with marks, so the roster reopens on attendance.
 */
export function useRosterMarks(sessionId: string): {
  clear: () => void;
  marks: RosterMarks;
  setMarks: (update: SetStateAction<RosterMarks>) => void;
  stored: boolean;
} {
  const [marks, setLocal] = useState<RosterMarks>({});
  const [stored, setStored] = useState(false);

  useEffect(() => {
    let live = true;
    void readAll().then((all) => {
      const saved = all[sessionId];
      if (!live || saved === undefined || Object.keys(saved).length === 0) return;
      setStored(true);
      // A tap made while the store was read stays over the stored mark.
      setLocal((current) => ({ ...saved, ...current }));
    });
    return () => {
      live = false;
    };
  }, [sessionId]);

  const setMarks = useCallback(
    (update: SetStateAction<RosterMarks>) =>
      setLocal((current) => {
        const next = typeof update === "function" ? update(current) : update;
        void store(sessionId, next);
        return next;
      }),
    [sessionId],
  );
  const clear = useCallback(() => {
    setLocal({});
    setStored(false);
    void store(sessionId, undefined);
  }, [sessionId]);

  return { clear, marks, setMarks, stored };
}
