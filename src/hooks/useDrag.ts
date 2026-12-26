import * as React from 'react';
import { isEqual, useEvent, useLayoutEffect } from '@rc-component/util';
import { UnstableContext } from '../context';
import type { Direction, OnStartMove } from '../interface';
import { getDecimal, type OffsetValues } from './useOffset';

/** Drag to delete offset. It's a user experience number for dragging out */
const REMOVE_DIST = 130;

type StartDrag = (...args: Parameters<OnStartMove>) => boolean;

function findTouch(touches: TouchList, id: number) {
  for (let i = 0; i < touches.length; i += 1) {
    if (touches[i].identifier === id) {
      return touches[i];
    }
  }
  return undefined;
}

function useDrag(
  containerRef: React.RefObject<HTMLDivElement | null>,
  direction: Direction,
  rawValues: number[],
  min: number,
  max: number,
  formatValue: (value: number) => number,
  triggerChange: (values: number[]) => void,
  finishChange: (draggingDelete: boolean, interrupted: boolean) => void,
  offsetValues: OffsetValues,
  editable: boolean,
  minCount: number,
  isHandleDisabled: (index: number) => boolean,
): [
  draggingIndex: number,
  draggingValue: number,
  draggingDelete: boolean,
  returnValues: number[],
  onStartMove: StartDrag,
  isTouchDragging: () => boolean,
] {
  const [draggingValue, setDraggingValue] = React.useState<number>(null!);
  const [draggingIndex, setDraggingIndex] = React.useState(-1);
  const [draggingDelete, setDraggingDelete] = React.useState(false);
  const [cacheValues, setCacheValues] = React.useState(rawValues);
  const [originValues, setOriginValues] = React.useState(rawValues);

  const activeDrag = React.useRef<{ touch: boolean; clear: () => void } | null>(null);
  const isTouchDragging = () => activeDrag.current?.touch === true;

  const { onDragStart, onDragChange } = React.useContext(UnstableContext);

  useLayoutEffect(() => {
    if (draggingIndex === -1) {
      setCacheValues(rawValues);
    }
  }, [rawValues, draggingIndex]);

  const cancelDrag = React.useCallback(() => {
    if (activeDrag.current) {
      activeDrag.current.clear();
      setDraggingIndex(-1);
      setDraggingDelete(false);
    }
  }, []);

  React.useEffect(() => cancelDrag, [cancelDrag]);

  const hasChanged = useEvent((start: number[]) => !isEqual(start, rawValues, true));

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
    triggerChange(changeValues);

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
        offset = formatStartValue - startValue;
        // Cut number in case to be like 0.30000000000000004
        const maxDecimal = Math.max(...[...originValues, formatStartValue].map(getDecimal));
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

  const onStartMove: StartDrag = (e, valueIndex, startValues?: number[]) => {
    e.stopPropagation();

    // Neither a second finger nor mouse events should take over a touch drag.
    const touch = 'targetTouches' in e;
    if (isTouchDragging() || (touch && activeDrag.current)) {
      return false;
    }

    const initialValues = startValues || rawValues;
    // Defensive: should not happen as Handle.tsx blocks this when handle is disabled
    if (isHandleDisabled(valueIndex)) {
      return false;
    }

    // A new mouse press can follow a lost mouseup.
    activeDrag.current?.clear();
    const originValue = initialValues[valueIndex];

    setDraggingIndex(valueIndex);
    setDraggingValue(originValue);
    setOriginValues(initialValues);
    setCacheValues(initialValues);
    setDraggingDelete(false);

    // An earlier, ignored finger may still be first in targetTouches.
    const start = 'targetTouches' in e ? (e.changedTouches[0] ?? e.targetTouches[0]) : e;
    const touchId = 'identifier' in start ? start.identifier : undefined;
    const { pageX: startX, pageY: startY } = start;
    // Touch events stay on the original node, even if handleRender removes it.
    const target = touch ? e.target : e.currentTarget;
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

      const move = event as MouseEvent | TouchEvent;
      const point = 'targetTouches' in move ? findTouch(move.targetTouches, touchId) : move;
      if (!point) {
        return;
      }
      const { pageX: moveX, pageY: moveY } = point;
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
      // A touch ending on a handle child can bubble here with a different target.
      const remaining = (event as TouchEvent).touches;
      if (remaining && findTouch(remaining, touchId)) {
        return;
      }

      if (event.type === 'touchend' && event.cancelable) {
        event.preventDefault();
      }

      activeDrag.current?.clear();
      finishChange(deleteMark, event.type === 'dragend');

      setDraggingIndex(-1);
      setDraggingDelete(false);
    };

    const onWindowBlur = () => {
      cancelDrag();
      // Compare committed values: movement within a step can leave them unchanged.
      if (hasChanged(rawValues)) {
        finishChange(deleteMark, false);
      }
    };

    if (touch) {
      target.addEventListener('touchend', onMouseUp);
      target.addEventListener('touchcancel', onMouseUp);
      target.addEventListener('touchmove', onMouseMove);
    } else {
      // The release may happen in another window.
      doc.defaultView?.addEventListener('blur', onWindowBlur);
      doc.addEventListener('mouseup', onMouseUp, true);
      // A native drag can take over the mouse gesture and suppress mouseup.
      doc.addEventListener('dragend', onMouseUp, true);
      doc.addEventListener('mousemove', onMouseMove);
    }
    activeDrag.current = {
      touch,
      clear() {
        target.removeEventListener('touchmove', onMouseMove);
        target.removeEventListener('touchend', onMouseUp);
        target.removeEventListener('touchcancel', onMouseUp);
        doc.defaultView?.removeEventListener('blur', onWindowBlur);
        doc.removeEventListener('mouseup', onMouseUp, true);
        doc.removeEventListener('dragend', onMouseUp, true);
        doc.removeEventListener('mousemove', onMouseMove);
        activeDrag.current = null;
      },
    };
    return true;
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

  return [draggingIndex, draggingValue, draggingDelete, returnValues, onStartMove, isTouchDragging];
}

export default useDrag;
