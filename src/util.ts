import type { Direction } from './interface';

export function getOffset(value: number, min: number, max: number) {
  return min === max ? 0 : (value - min) / (max - min);
}

export function getDirectionStyle(direction: Direction, value: number, min: number, max: number) {
  const offset = getOffset(value, min, max);

  const positionStyle: React.CSSProperties = {};

  switch (direction) {
    case 'rtl':
      positionStyle.right = `${offset * 100}%`;
      positionStyle.transform = 'translateX(50%)';
      break;

    case 'btt':
      positionStyle.bottom = `${offset * 100}%`;
      positionStyle.transform = 'translateY(50%)';
      break;

    case 'ttb':
      positionStyle.top = `${offset * 100}%`;
      positionStyle.transform = 'translateY(-50%)';
      break;

    default:
      positionStyle.left = `${offset * 100}%`;
      positionStyle.transform = 'translateX(-50%)';
      break;
  }

  return positionStyle;
}

/** Return index value if is list or return value directly */
export function getIndex<T>(value: T | T[], index: number) {
  return Array.isArray(value) ? value[index] : value;
}

/**
 * Decimal places of a number as written, including exponent forms (`1e-8` has 8).
 */
export function getDecimal(num: number) {
  const [coefficient, exponent = '0'] = String(num).toLowerCase().split('e');
  return Math.max(0, (coefficient.split('.')[1] || '').length - Number(exponent));
}

/**
 * Decimal places of the step grid `min`, `min + step`, `min + 2 * step`, ...
 * `max` is left out: an upper bound written with more digits (1.0000000000000002)
 * must not keep float error such as 0.6000000000000001 in the values below it.
 */
export function getStepDecimal(step: number, min: number) {
  return Math.max(getDecimal(step), getDecimal(min));
}
