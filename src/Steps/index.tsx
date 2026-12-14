import * as React from 'react';
import type { InternalMarkObj } from '../Marks';
import SliderContext from '../context';
import Dot from './Dot';

export interface StepsProps {
  prefixCls: string;
  marks: InternalMarkObj[];
  dots?: boolean;
  style?: React.CSSProperties | ((dotValue: number) => React.CSSProperties);
  activeStyle?: React.CSSProperties | ((dotValue: number) => React.CSSProperties);
}

const Steps: React.FC<StepsProps> = (props) => {
  const { prefixCls, marks, dots, style, activeStyle } = props;
  const { min, max, step } = React.useContext(SliderContext);

  const stepDots = React.useMemo<number[]>(() => {
    const dotSet = new Set<number>();

    // Add marks
    marks.forEach((mark) => {
      dotSet.add(mark.value);
    });

    // Fill dots
    if (dots && step !== null) {
      // Compute each dot from `min` and cut it to the decimals of `step`, `min` and `max`,
      // so that float error (0.1 + 0.2) neither drops the dot at `max` nor duplicates a mark
      const getDecimal = (num: number) => {
        const [coefficient, exponent = '0'] = String(num).toLowerCase().split('e');
        return Math.max(0, (coefficient.split('.')[1] || '').length - Number(exponent));
      };
      // toFixed(digits) throws RangeError for digits > 100.  When the step
      // needs more than 100 decimal places (e.g. step=1e-101) the values are
      // already distinct in float64, so we skip toFixed entirely and use the
      // raw computed value.
      const rawDecimal = Math.max(getDecimal(step), getDecimal(max), getDecimal(min));
      const useRaw = rawDecimal > 100;
      const maxDecimal = useRaw ? 0 : rawDecimal;
      // One more than the whole steps that fit, in case float error makes the count one short.
      // (max - min) can overflow to Infinity for extreme values; skip the loop in that case.
      const count = Math.floor((max - min) / step) + 1;
      if (!isFinite(count)) {
        return Array.from(dotSet);
      }
      // For the useRaw path, float multiplication (e.g. 9 * 1e-101) introduces
      // a small error that can push computed values just above max or away from
      // an exact mark.  Snap to max, min, or any mark within that rounding error
      // (a few ulps of the value, never more than half a step), so a mark that
      // is really off the step grid does not replace the dot next to it.
      const snapRaw = (val: number): number => {
        const tol = Math.min(
          step * 0.5,
          4 * Number.EPSILON * Math.max(Math.abs(val), Math.abs(min)),
        );
        if (Math.abs(val - max) <= tol) return max;
        if (Math.abs(val - min) <= tol) return min;
        for (const mark of marks) {
          if (Math.abs(val - mark.value) <= tol) return mark.value;
        }
        return val;
      };
      for (let index = 0; index <= count; index += 1) {
        const raw = min + index * step;
        const current = useRaw ? snapRaw(raw) : Number(raw.toFixed(maxDecimal));
        if (current <= max) {
          dotSet.add(current);
        }
      }
    }

    return Array.from(dotSet);
  }, [min, max, step, dots, marks]);

  return (
    <div className={`${prefixCls}-step`}>
      {stepDots.map<React.ReactNode>((dotValue) => (
        <Dot
          prefixCls={prefixCls}
          key={dotValue}
          value={dotValue}
          style={style}
          activeStyle={activeStyle}
        />
      ))}
    </div>
  );
};

export default Steps;
