import { deviceStorage } from "@pilates/mobile-core";
import { type SetStateAction, useCallback, useEffect, useRef, useState } from "react";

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
      // The ones kept from an earlier visit stay under this visit's.
      else all[sessionId] = { ...all[sessionId], ...marks };
      await deviceStorage.setItem(preClassMarksKey, JSON.stringify(all));
    })
    .catch(() => undefined);
  return writes;
}

/**
 * The Trainer's unsaved taps on one class (owner decision 1.2b, E-I07T):
 * they live on the device until attendance is saved, so marks made before
 * the class survive leaving the roster. `kept` are the ones an earlier visit
 * left, which never stand over a saved outcome; `marks` are this visit's.
 * `latest` reads them at once, before a tap is drawn.
 * `stored` says the class came back with marks, so the roster reopens on
 * attendance.
 */
export function useRosterMarks(sessionId: string): {
  clear: () => void;
  kept: RosterMarks;
  latest: () => RosterMarks;
  marks: RosterMarks;
  setMarks: (update: SetStateAction<RosterMarks>) => void;
  stored: boolean;
} {
  const [marks, setLocal] = useState<RosterMarks>({});
  const [kept, setKept] = useState<RosterMarks>({});
  const taps = useRef<RosterMarks>({});

  useEffect(() => {
    let live = true;
    void readAll().then((all) => {
      const saved = all[sessionId];
      if (!live || saved === undefined || Object.keys(saved).length === 0) return;
      setKept(saved);
    });
    return () => {
      live = false;
    };
  }, [sessionId]);

  const setMarks = useCallback(
    (update: SetStateAction<RosterMarks>) => {
      taps.current = typeof update === "function" ? update(taps.current) : update;
      setLocal(taps.current);
      void store(sessionId, taps.current);
    },
    [sessionId],
  );
  const latest = useCallback(() => taps.current, []);
  const clear = useCallback(() => {
    taps.current = {};
    setLocal({});
    setKept({});
    void store(sessionId, undefined);
  }, [sessionId]);

  return { clear, kept, latest, marks, setMarks, stored: Object.keys(kept).length > 0 };
}
