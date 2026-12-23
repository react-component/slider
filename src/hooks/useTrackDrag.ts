import { isEqual } from '@rc-component/util';
import * as React from 'react';
import type { InternalMarkObj } from '../Marks';

type Value = number | number[] | null | undefined;

/** Preserve a translated range only while its values and alignment rules still match. */
export default function useTrackDrag(
  value: Value,
  mergedValue: Value,
  rangeDraggableTrack: boolean,
  mergedMin: number,
  mergedMax: number,
  mergedStep: number | null,
  markList: InternalMarkObj[],
) {
  const markValues = React.useMemo(() => markList.map((mark) => mark.value), [markList]);
  const [trackDrag, setTrackDrag] = React.useState<{
    values: number[];
    pendingFrom?: { value: typeof value; preserve: boolean };
    min: number;
    max: number;
    step: number | null;
    marks: number[];
  } | null>(null);

  // Keep displaying the accepted range while a controlled parent defers its update.
  let preserveTrack = false;
  if (trackDrag) {
    const sameScale =
      rangeDraggableTrack &&
      trackDrag.min === mergedMin &&
      trackDrag.max === mergedMax &&
      trackDrag.step === mergedStep &&
      isEqual(trackDrag.marks, markValues, true);
    if (sameScale && isEqual(mergedValue, trackDrag.values, true)) {
      preserveTrack = true;
      if (trackDrag.pendingFrom) {
        setTrackDrag({ ...trackDrag, pendingFrom: undefined });
      }
    } else if (
      sameScale &&
      trackDrag.pendingFrom &&
      isEqual(mergedValue, trackDrag.pendingFrom.value, true)
    ) {
      preserveTrack = trackDrag.pendingFrom.preserve;
    } else {
      setTrackDrag(null);
    }
  }

  const updateTrack = (values: number[], preserve: boolean) => {
    setTrackDrag(
      preserve
        ? {
            values: [...values],
            pendingFrom: value === undefined ? undefined : { value, preserve: preserveTrack },
            min: mergedMin,
            max: mergedMax,
            step: mergedStep,
            marks: markValues,
          }
        : null,
    );
  };

  return [preserveTrack, updateTrack] as const;
}
