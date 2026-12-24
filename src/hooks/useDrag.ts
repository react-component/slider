import * as React from 'react';
import { isEqual, useEvent, useLayoutEffect } from '@rc-component/util';
import { UnstableContext } from '../context';
import type { Direction, OnStartMove } from '../interface';
import { getDecimal, type OffsetValues } from './useOffset';

/** Drag to delete offset. It's a user experience number for dragging out */
const REMOVE_DIST = 130;

function getPosition(e: React.MouseEvent | React.TouchEvent | MouseEvent | TouchEvent) {
  const obj = 'targetTouches' in e ? e.targetTouches[0] : e;

  return { pageX: obj.pageX, pageY: obj.pageY };
}

// A translated range can contain off-step values. Keep it until the scale or value changes.
export function useTrackValues(value: number | number[] | null, scale: number[] | null) {
  const [track, setTrack] = React.useState<{
    scale: number[];
    values: number[];
    pending?: { from: typeof value; preserve: boolean };
  } | null>(null);

  let preserve = false;
  if (track) {
    if (!isEqual(scale, track.scale, true)) {
      setTrack(null);
    } else if (isEqual(value, track.values, true)) {
      preserve = true;
      if (track.pending) {
        setTrack({ ...track, pending: undefined });
      }
    } else if (track.pending && isEqual(value, track.pending.from, true)) {
      // A controlled parent may still be displaying the previous range.
      preserve = track.pending.preserve;
    } else {
      setTrack(null);
    }
  }

  const update = (values: number[] | null, controlled: boolean) => {
    const pending = controlled ? { from: value, preserve } : undefined;
    setTrack(values && scale ? { scale, values: [...values], pending } : null);
  };

  return [preserve, update] as const;
}

function useDrag(
  containerRef: React.RefObject<HTMLDivElement | null>,
  direction: Direction,
  rawValues: number[],
  min: number,
  max: number,
  formatValue: (value: number) => number,
  triggerChange: (values: number[], fromTrack: boolean) => void,
  finishChange: (draggingDelete: boolean) => void,
  offsetValues: OffsetValues,
  editable: boolean,
  minCount: number,
  isHandleDisabled: (index: number) => boolean,
): [
  draggingIndex: number,
  draggingValue: number,
  draggingDelete: boolean,
  returnValues: number[],
  onStartMove: OnStartMove,
] {
  const [draggingValue, setDraggingValue] = React.useState<number>(null!);
  const [draggingIndex, setDraggingIndex] = React.useState(-1);
  const [draggingDelete, setDraggingDelete] = React.useState(false);
  const [cacheValues, setCacheValues] = React.useState(rawValues);
  const [originValues, setOriginValues] = React.useState(rawValues);

  const mouseMoveEventRef = React.useRef<EventListener | null>(null);
  const mouseUpEventRef = React.useRef<EventListener | null>(null);
  const touchEventTargetRef = React.useRef<Element | null>(null);

  const { onDragStart, onDragChange } = React.useContext(UnstableContext);

  useLayoutEffect(() => {
    if (draggingIndex === -1) {
      setCacheValues(rawValues);
    }
  }, [rawValues, draggingIndex]);

  // Clean up event
  React.useEffect(
    () => () => {
      const doc = touchEventTargetRef.current?.ownerDocument;
      if (mouseMoveEventRef.current) {
        doc?.removeEventListener('mousemove', mouseMoveEventRef.current);
      }
      if (mouseUpEventRef.current) {
        doc?.removeEventListener('mouseup', mouseUpEventRef.current, true);
      }
      if (touchEventTargetRef.current) {
        if (mouseMoveEventRef.current) {
          touchEventTargetRef.current.removeEventListener('touchmove', mouseMoveEventRef.current);
        }
        if (mouseUpEventRef.current) {
          touchEventTargetRef.current.removeEventListener('touchend', mouseUpEventRef.current);
          touchEventTargetRef.current.removeEventListener('touchcancel', mouseUpEventRef.current);
        }
      }
    },
    [],
  );

  const flushValues = (nextValues: number[], nextValue?: number, deleteMark?: boolean) => {
    // Perf: Only update state when value changed
    if (nextValue !== undefined) {
      setDraggingValue(nextValue);
    }
    setCacheValues(nextValues);

    let changeValues = nextValues;
    if (deleteMark) {
      changeValues = nextValues.filter((_, i) => i !== draggingIndex);
    }
    triggerChange(changeValues, draggingIndex === -1);

    // Optional callback for drag change (not used in current implementation)
    if (onDragChange) {
      onDragChange({
        rawValues: nextValues,
        deleteIndex: deleteMark ? draggingIndex : -1,
        draggingIndex,
        draggingValue: nextValue as number,
      });
    }
  };

  const updateCacheValue = useEvent(
    (valueIndex: number, offsetPercent: number, deleteMark: boolean) => {
      if (valueIndex === -1) {
        // >>>> Dragging on the track
        // Defensive: should not happen as Tracks/index.tsx blocks this when any handle is disabled
        if (originValues.some((_, index) => isHandleDisabled(index))) {
          return;
        }

        const startValue = originValues[0];
        const endValue = originValues[originValues.length - 1];
        const maxStartOffset = min - startValue;
        const maxEndOffset = max - endValue;

        // Get valid offset
        let offset = offsetPercent * (max - min);
        offset = Math.max(offset, maxStartOffset);
        offset = Math.min(offset, maxEndOffset);

        // Use first value to revert back of valid offset (like steps marks)
        const formatStartValue = formatValue(startValue + offset);
        // Snapping the first handle can push the last one past max.
        const atEnd = formatStartValue - startValue > maxEndOffset;
        offset = atEnd ? maxEndOffset : formatStartValue - startValue;
        // Cut number in case to be like 0.30000000000000004
        const maxDecimal = Math.max(
          ...[...originValues, atEnd ? max : formatStartValue].map(getDecimal),
        );
        const cloneCacheValues = originValues.map<number>((val) =>
          Number((val + offset).toFixed(maxDecimal)),
        );
        flushValues(cloneCacheValues);
      } else {
        // >>>> Dragging on the handle
        const offsetDist = (max - min) * offsetPercent;

        // Always start with the valueIndex origin value
        const cloneValues = [...cacheValues];
        cloneValues[valueIndex] = originValues[valueIndex];

        const next = offsetValues(cloneValues, offsetDist, valueIndex, 'dist');

        flushValues(next.values, next.value, deleteMark);
      }
    },
  );

  const onStartMove: OnStartMove = (e, valueIndex, startValues?: number[]) => {
    e.stopPropagation();

    const initialValues = startValues || rawValues;
    // Defensive: should not happen as Handle.tsx blocks this when handle is disabled
    if (isHandleDisabled(valueIndex)) {
      return;
    }

    const originValue = initialValues[valueIndex];

    setDraggingIndex(valueIndex);
    setDraggingValue(originValue);
    setOriginValues(initialValues);
    setCacheValues(initialValues);
    setDraggingDelete(false);

    const { pageX: startX, pageY: startY } = getPosition(e);
    const doc = e.currentTarget.ownerDocument;

    // We declare it here since closure can't get outer latest value
    let deleteMark = false;

    // Optional callback for drag start (not used in current implementation)
    if (onDragStart) {
      onDragStart({
        rawValues: initialValues,
        draggingIndex: valueIndex,
        draggingValue: originValue,
      });
    }

    // Moving
    const onMouseMove: EventListener = (event) => {
      const container = containerRef.current;
      if (!container) {
        return;
      }

      // Touch events become non-cancelable once the browser has started scrolling
      if (event.cancelable) {
        event.preventDefault();
      }

      const { pageX: moveX, pageY: moveY } = getPosition(event as MouseEvent | TouchEvent);
      const offsetX = moveX - startX;
      const offsetY = moveY - startY;

      const { width, height } = container.getBoundingClientRect();

      let offSetPercent: number;
      let removeDist: number;

      switch (direction) {
        case 'btt':
          offSetPercent = -offsetY / height;
          removeDist = offsetX;
          break;

        case 'ttb':
          offSetPercent = offsetY / height;
          removeDist = offsetX;
          break;

        case 'rtl':
          offSetPercent = -offsetX / width;
          removeDist = offsetY;
          break;

        default:
          offSetPercent = offsetX / width;
          removeDist = offsetY;
      }

      // Check if need mark remove
      deleteMark = editable
        ? Math.abs(removeDist) > REMOVE_DIST && minCount < cacheValues.length
        : false;
      setDraggingDelete(deleteMark);

      updateCacheValue(valueIndex, offSetPercent, deleteMark);
    };

    // End
    const onMouseUp: EventListener = (event) => {
      if (event.type === 'touchend' && event.cancelable) {
        event.preventDefault();
      }

      doc.removeEventListener('mouseup', onMouseUp, true);
      doc.removeEventListener('mousemove', onMouseMove);
      if (touchEventTargetRef.current) {
        if (mouseMoveEventRef.current) {
          touchEventTargetRef.current.removeEventListener('touchmove', mouseMoveEventRef.current);
        }
        if (mouseUpEventRef.current) {
          touchEventTargetRef.current.removeEventListener('touchend', mouseUpEventRef.current);
          touchEventTargetRef.current.removeEventListener('touchcancel', mouseUpEventRef.current);
        }
      }
      mouseMoveEventRef.current = null;
      mouseUpEventRef.current = null;
      touchEventTargetRef.current = null;

      finishChange(deleteMark);

      setDraggingIndex(-1);
      setDraggingDelete(false);
    };

    doc.addEventListener('mouseup', onMouseUp, true);
    doc.addEventListener('mousemove', onMouseMove);
    e.currentTarget.addEventListener('touchend', onMouseUp);
    e.currentTarget.addEventListener('touchcancel', onMouseUp);
    e.currentTarget.addEventListener('touchmove', onMouseMove);
    mouseMoveEventRef.current = onMouseMove;
    mouseUpEventRef.current = onMouseUp;
    touchEventTargetRef.current = e.currentTarget;
  };

  // Only return cache value when it mapping with rawValues
  const returnValues = React.useMemo(() => {
    const sourceValues = [...rawValues].sort((a, b) => a - b);
    const targetValues = [...cacheValues].sort((a, b) => a - b);

    const counts: Record<number, number> = {};
    targetValues.forEach((val) => {
      counts[val] = (counts[val] || 0) + 1;
    });
    sourceValues.forEach((val) => {
      counts[val] = (counts[val] || 0) - 1;
    });

    const maxDiffCount = editable ? 1 : 0;
    const diffCount: number = Object.values(counts).reduce(
      (prev, next) => prev + Math.abs(next),
      0,
    );

    return diffCount <= maxDiffCount ? cacheValues : rawValues;
  }, [rawValues, cacheValues, editable]);

  return [draggingIndex, draggingValue, draggingDelete, returnValues, onStartMove];
}

export default useDrag;
