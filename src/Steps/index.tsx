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
      // Compute each dot from `min` and cut it like `formatStepValue` does, so that
      // float error (0.1 + 0.2) neither drops the dot at `max` nor duplicates a mark
      const getDecimal = (num: number) => (String(num).split('.')[1] || '').length;
      const maxDecimal = Math.max(getDecimal(step), getDecimal(max), getDecimal(min));
      for (let index = 0; ; index += 1) {
        const current = Number((min + index * step).toFixed(maxDecimal));
        if (current > max) {
          break;
        }
        dotSet.add(current);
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
