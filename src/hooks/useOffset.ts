import * as React from 'react';
import type { InternalMarkObj } from '../Marks';

/** Format the value in the range of [min, max] */
type FormatRangeValue = (value: number) => number;

/** Format value align with step */
type FormatStepValue = (value: number, stepOffset?: number) => number;

/** Format value align with step & marks */
type FormatValue = (value: number) => number;

type GetInsertionValue = (values: number[], index: number) => number | undefined;

type OffsetMode = 'unit' | 'dist';
type IsHandleDisabled = (index: number) => boolean;

type OffsetValue = (
  values: number[],
  offset: number | 'min' | 'max',
  valueIndex: number,
  mode?: OffsetMode,
) => number;

export type OffsetValues = (
  values: number[],
  offset: number | 'min' | 'max',
  valueIndex: number,
  mode?: OffsetMode,
) => {
  value: number;
  values: number[];
};

export const getDecimal = (num: number) => {
  const [base, exponent = '0'] = String(num).split('e');
  const decimal = (base.split('.')[1] || '').length - Number(exponent);
  return Math.min(Math.max(decimal, 0), 100);
};

/**
 * Get the effective moving range for a handle.
 * Disabled handles are treated as fixed anchors, and `pushable` is applied as the gap
 * that enabled handles must keep away from those anchors.
 */
export const getDisabledBoundaryValues = (
  values: number[],
  valueIndex: number,
  min: number,
  max: number,
  pushable: false | number,
  isHandleDisabled: IsHandleDisabled,
): [number, number] => {
  const pushGap = typeof pushable === 'number' ? pushable : 0;
  let minBound = min;
  let maxBound = max;

  for (let i = valueIndex - 1; i >= 0; i -= 1) {
    if (isHandleDisabled(i)) {
      minBound = values[i] + pushGap;
      break;
    }
  }

  for (let i = valueIndex + 1; i < values.length; i += 1) {
    if (isHandleDisabled(i)) {
      maxBound = values[i] - pushGap;
      break;
    }
  }

  return [minBound, maxBound];
};

/**
 * Find the nearest enabled handle that can accept the target value.
 * A handle is only considered when the target value falls inside its disabled-anchor
 * boundaries, so clicking outside an enabled segment becomes a no-op.
 */
export const getClosestEnabledHandleIndex = (
  values: number[],
  targetValue: number,
  min: number,
  max: number,
  pushable: false | number,
  isHandleDisabled: IsHandleDisabled,
) => {
  let closestIndex = -1;
  let closestDist = max - min;
  let bounds: [number, number] | undefined;

  values.forEach((value, index) => {
    if (isHandleDisabled(index)) {
      bounds = undefined;
      return;
    }

    // Consecutive enabled handles share the same pair of disabled anchors.
    if (!bounds) {
      bounds = getDisabledBoundaryValues(values, index, min, max, pushable, isHandleDisabled);
    }
    const [minBound, maxBound] = bounds;

    if (minBound <= targetValue && targetValue <= maxBound) {
      const dist = Math.abs(targetValue - value);
      if (dist <= closestDist) {
        closestDist = dist;
        closestIndex = index;
      }
    }
  });

  return closestIndex;
};

function getDecimalPlaces(value: number) {
  // For example, 1.25e-7 has nine decimal places.
  const [coefficient, exponent = '0'] = String(value).split('e');
  const fraction = coefficient.split('.')[1] || '';
  return Math.max(0, fraction.length - Number(exponent));
}

export default function useOffset(
  min: number,
  max: number,
  step: number,
  markList: InternalMarkObj[],
  allowCross: boolean,
  pushable: false | number,
  isHandleDisabled: IsHandleDisabled,
): [FormatValue, OffsetValues, GetInsertionValue] {
  const formatRangeValue: FormatRangeValue = React.useCallback(
    (val) => Math.max(min, Math.min(max, val)),
    [min, max],
  );

  const formatStepValue: FormatStepValue = React.useCallback(
    (val, stepOffset = 0) => {
      if (step !== null) {
        const stepIndex = Math.round((formatRangeValue(val) - min) / step);
        const delta = (stepIndex + stepOffset) * step;
        const stepValue = min + delta;

        // A tiny origin can be lost in the sum. It should not suppress step rounding.
        const precision = Math.max(
          getDecimalPlaces(step),
          stepValue === delta ? 0 : getDecimalPlaces(min),
        );
        const fixedValue = precision <= 100 ? Number(stepValue.toFixed(precision)) : stepValue;

        return min <= fixedValue && fixedValue <= max ? fixedValue : null!;
      }
      return null!;
    },
    [step, min, max, formatRangeValue],
  );

  const formatValue = React.useCallback<FormatValue>(
    (val) => {
      const formatNextValue = formatRangeValue(val);

      // List align values
      const alignValues = markList.map<number>((mark) => mark.value);
      const stepValue = formatStepValue(val);
      if (stepValue !== null) {
        alignValues.push(stepValue);
      }

      // min & max
      alignValues.push(min, max);

      // Align with marks
      let closeValue = alignValues[0];
      let closeDist = max - min;

      alignValues.forEach((alignValue) => {
        const dist = Math.abs(formatNextValue - alignValue);
        if (dist <= closeDist) {
          closeValue = alignValue;
          closeDist = dist;
        }
      });

      return closeValue;
    },
    [min, max, markList, formatRangeValue, formatStepValue],
  );

  // ========================== Offset ==========================
  // Single Value
  const offsetValue: OffsetValue = (values, offset, valueIndex, mode = 'unit') => {
    if (typeof offset === 'number') {
      let nextValue: number;
      const originValue = values[valueIndex];

      // Only used for `dist` mode
      const targetDistValue = originValue + offset;

      // Compare next step value & mark value which is best match
      let potentialValues: number[] = [];
      markList.forEach((mark) => {
        potentialValues.push(mark.value);
      });

      // Min & Max
      potentialValues.push(min, max);

      // In case origin value is align with mark but not with step
      potentialValues.push(formatStepValue(originValue));

      // Put offset step value also
      const sign = offset > 0 ? 1 : -1;

      if (mode === 'unit') {
        potentialValues.push(formatStepValue(originValue + sign * step));
      } else {
        potentialValues.push(formatStepValue(targetDistValue));
      }

      // Find close one
      potentialValues = potentialValues
        .filter((val) => val !== null)
        // Remove reverse value
        .filter((val) => (offset < 0 ? val <= originValue : val >= originValue));

      if (mode === 'unit') {
        // `unit` mode can not contain itself
        potentialValues = potentialValues.filter((val) => val !== originValue);
      }

      const compareValue = mode === 'unit' ? originValue : targetDistValue;

      nextValue = potentialValues[0];
      let valueDist = Math.abs(nextValue - compareValue);

      potentialValues.forEach((potentialValue) => {
        const dist = Math.abs(potentialValue - compareValue);
        if (dist < valueDist) {
          nextValue = potentialValue;
          valueDist = dist;
        }
      });

      // Out of range will back to range
      if (nextValue === undefined) {
        return offset < 0 ? min : max;
      }

      // `dist` mode
      if (mode === 'dist') {
        return nextValue;
      }

      // `unit` mode may need another round
      if (Math.abs(offset) > 1) {
        const cloneValues = [...values];
        cloneValues[valueIndex] = nextValue;

        return offsetValue(cloneValues, offset - sign, valueIndex, mode);
      }

      return nextValue;
    } else if (offset === 'min') {
      return min;
    } else if (offset === 'max') {
      return max;
    }

    // Unreachable since `offset` is typed as number | 'min' | 'max'.
    return max;
  };

  const needPush = (startValue: number, endValue: number) => {
    const dist = endValue - startValue;
    // Aligned decimal values can subtract to just below the configured gap.
    const tolerance =
      Number.EPSILON *
      Math.max(Math.abs(startValue), Math.abs(endValue), Math.abs(Number(pushable)));

    return (
      (pushable === null && dist === 0) ||
      (typeof pushable === 'number' && dist < pushable - tolerance)
    );
  };

  const getAllowedValue = (value: number, previous?: number, next?: number) => {
    const candidates = markList.map((mark) => mark.value);
    if (step !== null) {
      // Offset the rounded index so decimal rounding cannot skip an adjacent step.
      candidates.push(
        formatStepValue(value, -1),
        formatStepValue(value, 1),
        formatStepValue(value),
      );
    }
    candidates.push(min, max);

    let closest: number | undefined;
    let distance = Infinity;
    candidates.forEach((candidate) => {
      // Check each gap independently to allow for decimal rounding on both sides.
      if (
        candidate === null ||
        candidate < min ||
        candidate > max ||
        (previous !== undefined && needPush(previous, candidate)) ||
        (next !== undefined && needPush(candidate, next))
      ) {
        return;
      }
      const dist = Math.abs(value - candidate);
      if (dist <= distance) {
        closest = candidate;
        distance = dist;
      }
    });
    return closest;
  };

  const getInsertionValue: GetInsertionValue = (values, index) =>
    getAllowedValue(values[index], values[index - 1], values[index + 1]);

  const pushHandle = (values: number[], index: number, direction: 1 | -1) => {
    const neighbor = values[index - direction];
    const forward = direction === 1;
    const needsPush = forward
      ? needPush(neighbor, values[index])
      : needPush(values[index], neighbor);
    if (!needsPush) {
      return;
    }

    // With pushable and marks only, move to the next distinct mark.
    if (pushable === null) {
      values[index] = offsetValue(values, direction, index);
      return;
    }

    // Jump to the gap boundary instead of walking every intervening step.
    const target = neighbor + direction * Number(pushable);
    values[index] = forward
      ? (getAllowedValue(target, neighbor) ?? max)
      : (getAllowedValue(target, undefined, neighbor) ?? min);
  };

  // Values
  const offsetValues: OffsetValues = (values, offset, valueIndex, mode = 'unit') => {
    const nextValues = values.map<number>(formatValue);
    const originValue = nextValues[valueIndex];

    const [minBound, maxBound] = getDisabledBoundaryValues(
      nextValues,
      valueIndex,
      min,
      max,
      pushable,
      isHandleDisabled,
    );

    const nextValue = offsetValue(nextValues, offset, valueIndex, mode);
    nextValues[valueIndex] = nextValue;

    if (minBound <= maxBound) {
      nextValues[valueIndex] = Math.max(minBound, Math.min(maxBound, nextValues[valueIndex]));
    } else {
      nextValues[valueIndex] = originValue;
    }

    if (allowCross === false) {
      // >>>>> Allow Cross
      const pushNum = pushable || 0;

      // ============ AllowCross ===============
      if (valueIndex > 0 && nextValues[valueIndex - 1] !== originValue) {
        nextValues[valueIndex] = Math.max(
          nextValues[valueIndex],
          nextValues[valueIndex - 1] + pushNum,
        );
      }

      if (valueIndex < nextValues.length - 1 && nextValues[valueIndex + 1] !== originValue) {
        nextValues[valueIndex] = Math.min(
          nextValues[valueIndex],
          nextValues[valueIndex + 1] - pushNum,
        );
      }
    } else if (typeof pushable === 'number' || pushable === null) {
      // >>>>> Pushable
      // =============== Push ==================

      // >>>>>> Basic push
      // End values
      for (let i = valueIndex + 1; i < nextValues.length; i += 1) {
        if (isHandleDisabled(i)) {
          break;
        }
        pushHandle(nextValues, i, 1);
        const [, itemMaxBound] = getDisabledBoundaryValues(
          nextValues,
          i,
          min,
          max,
          pushable,
          isHandleDisabled,
        );
        nextValues[i] = Math.min(nextValues[i], itemMaxBound);
      }

      // Start values
      for (let i = valueIndex; i > 0; i -= 1) {
        if (isHandleDisabled(i - 1)) {
          break;
        }
        pushHandle(nextValues, i - 1, -1);
        const [itemMinBound] = getDisabledBoundaryValues(
          nextValues,
          i - 1,
          min,
          max,
          pushable,
          isHandleDisabled,
        );
        nextValues[i - 1] = Math.max(nextValues[i - 1], itemMinBound);
      }

      // >>>>> Revert back to safe push range
      // End to Start
      for (let i = nextValues.length - 1; i > 0; i -= 1) {
        if (isHandleDisabled(i) || isHandleDisabled(i - 1)) {
          continue;
        }
        pushHandle(nextValues, i - 1, -1);
        const [itemMinBound] = getDisabledBoundaryValues(
          nextValues,
          i - 1,
          min,
          max,
          pushable,
          isHandleDisabled,
        );
        nextValues[i - 1] = Math.max(nextValues[i - 1], itemMinBound);
      }

      // Start to End
      for (let i = 0; i < nextValues.length - 1; i += 1) {
        if (isHandleDisabled(i) || isHandleDisabled(i + 1)) {
          continue;
        }
        pushHandle(nextValues, i + 1, 1);
        const [, itemMaxBound] = getDisabledBoundaryValues(
          nextValues,
          i + 1,
          min,
          max,
          pushable,
          isHandleDisabled,
        );
        nextValues[i + 1] = Math.min(nextValues[i + 1], itemMaxBound);
      }
    }

    return {
      value: nextValues[valueIndex],
      values: nextValues,
    };
  };

  return [formatValue, offsetValues, getInsertionValue];
}
