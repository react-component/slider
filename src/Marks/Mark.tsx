import { KeyCode, useLayoutEffect } from '@rc-component/util';
import { clsx } from 'clsx';
import * as React from 'react';
import SliderContext from '../context';
import { getDirectionStyle } from '../util';

const controlSelector =
  'a[href], button, input, select, textarea, summary, label[for], [tabindex]:not([tabindex^="-"]), [contenteditable]:not([contenteditable="false"]), [role="button"], [role="link"]';

export interface MarkProps {
  prefixCls: string;
  children?: React.ReactNode;
  style?: React.CSSProperties;
  value: number;
  onClick: (value: number) => void;
}

const Mark: React.FC<MarkProps> = (props) => {
  const { prefixCls, style, children, value, onClick } = props;
  const {
    min,
    max,
    direction,
    disabled,
    keyboard,
    includedStart,
    includedEnd,
    included,
    classNames,
    styles,
  } = React.useContext(SliderContext);

  const textCls = `${prefixCls}-text`;

  // Let interactive labels own their focus instead of nesting controls in a button.
  const markRef = React.useRef<HTMLSpanElement>(null);
  const [hasControl, setHasControl] = React.useState(false);
  useLayoutEffect(() => {
    const mark = markRef.current;
    if (!mark || !children || typeof children !== 'object') {
      setHasControl(false);
      return;
    }

    const update = () => setHasControl(!!mark.querySelector(controlSelector));
    update();

    // A child component can replace its own text with a control without re-rendering Mark.
    if (typeof MutationObserver !== 'undefined') {
      const observer = new MutationObserver((records) => {
        // Ignore our own role and tabIndex changes.
        if (records.some(({ type, target }) => type === 'childList' || target !== mark)) {
          update();
        }
      });
      observer.observe(mark, {
        subtree: true,
        childList: true,
        attributeFilter: ['href', 'for', 'tabindex', 'contenteditable', 'role'],
      });
      return () => observer.disconnect();
    }
  }, [children]);

  const keyboardEnabled = !disabled && keyboard && !hasControl;

  // ============================ Offset ============================
  const positionStyle = getDirectionStyle(direction, value, min, max);

  return (
    <span
      ref={markRef}
      role={hasControl ? undefined : 'button'}
      tabIndex={hasControl ? undefined : keyboardEnabled ? 0 : -1}
      aria-disabled={(disabled && !hasControl) || undefined}
      className={clsx(textCls, classNames.mark, {
        [`${textCls}-active`]: included && includedStart <= value && value <= includedEnd,
      })}
      // Semantic styles < position < per mark `style`
      style={{ ...styles.mark, ...positionStyle, ...style }}
      onMouseDown={(e) => {
        e.stopPropagation();
      }}
      onClick={(event) => {
        // Portal clicks bubble through React even when their target is outside the mark.
        let node = event.target as Element | null;
        if (
          disabled ||
          node?.nodeType !== Node.ELEMENT_NODE ||
          !event.currentTarget.contains(node)
        ) {
          return;
        }

        // Stop before the mark's own button role. A wrapping label forwards clicks to its control.
        while (node && node !== event.currentTarget) {
          if (
            node.matches(controlSelector) ||
            (node.tagName === 'LABEL' && (node as HTMLLabelElement).control)
          ) {
            return;
          }
          node = node.parentElement;
        }
        onClick(value);
      }}
      onKeyDown={(event) => {
        if (!keyboardEnabled || event.target !== event.currentTarget) {
          return;
        }
        const { key, which } = event;
        if (key === 'Enter' || key === ' ' || which === KeyCode.ENTER || which === KeyCode.SPACE) {
          event.preventDefault();
          onClick(value);
        }
      }}
    >
      {children}
    </span>
  );
};

export default Mark;
