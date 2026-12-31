import { clsx } from 'clsx';
import * as React from 'react';
import SliderContext from '../context';
import Mark from './Mark';

export interface MarkObj {
  style?: React.CSSProperties;
  label?: React.ReactNode;
}

export interface InternalMarkObj extends MarkObj {
  value: number;
}

export interface MarksProps {
  prefixCls: string;
  marks?: InternalMarkObj[];
  onClick: (value: number) => void;
}

const Marks: React.FC<MarksProps> = (props) => {
  const { prefixCls, marks = [], onClick } = props;
  const { classNames, styles } = React.useContext(SliderContext);

  const markPrefixCls = `${prefixCls}-mark`;

  // Not render mark if empty
  if (!marks.length) {
    return null;
  }

  return (
    <div className={clsx(markPrefixCls, classNames.marks)} style={styles.marks}>
      {marks.map<React.ReactNode>(({ value, style, label }) => (
        <Mark key={value} prefixCls={markPrefixCls} style={style} value={value} onClick={onClick}>
          {label}
        </Mark>
      ))}
    </div>
  );
};

export default Marks;
