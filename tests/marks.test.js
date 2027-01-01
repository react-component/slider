/* eslint-disable max-len, no-undef */
import '@testing-library/jest-dom';
import { fireEvent, render } from '@testing-library/react';
import { spyElementPrototypes } from '@rc-component/util';
import React from 'react';
import Slider from '../src';

describe('marks', () => {
  beforeAll(() => {
    spyElementPrototypes(HTMLElement, {
      getBoundingClientRect: () => ({
        width: 100,
        height: 100,
      }),
    });
  });

  it('should render marks correctly when `marks` is not an empty object', () => {
    const marks = { 0: 0, 30: '30', 99: '', 100: '100' };

    const { container } = render(<Slider value={30} marks={marks} />);
    expect(container.getElementsByClassName('rc-slider-mark-text')).toHaveLength(4);
    expect(container.getElementsByClassName('rc-slider-mark-text')[0].innerHTML).toBe('0');
    expect(container.getElementsByClassName('rc-slider-mark-text')[1].innerHTML).toBe('30');
    expect(container.getElementsByClassName('rc-slider-mark-text')[2].innerHTML).toBe('');
    expect(container.getElementsByClassName('rc-slider-mark-text')[3].innerHTML).toBe('100');

    const { container: container2 } = render(<Slider range value={[0, 30]} marks={marks} />);
    expect(container2.getElementsByClassName('rc-slider-mark-text')).toHaveLength(4);
    expect(container2.getElementsByClassName('rc-slider-mark-text')[0].innerHTML).toBe('0');
    expect(container2.getElementsByClassName('rc-slider-mark-text')[1].innerHTML).toBe('30');
    expect(container2.getElementsByClassName('rc-slider-mark-text')[2].innerHTML).toBe('');
    expect(container2.getElementsByClassName('rc-slider-mark-text')[3].innerHTML).toBe('100');

    expect(container.querySelector('.rc-slider-with-marks')).toBeTruthy();
  });

  it('should render an empty string mark', () => {
    const { container } = render(
      <Slider
        defaultValue={0}
        marks={{
          0: 'empty',
          50: '',
          100: 'full',
        }}
      />,
    );

    expect(container.querySelector('.rc-slider-mark-text[style*="left: 50%"]')).toBeTruthy();
  });

  it('should select correct value while click on marks', () => {
    const marks = { 0: '0', 30: '30', 100: '100' };
    const onChange = jest.fn();
    const onChangeComplete = jest.fn();
    const { container } = render(
      <Slider marks={marks} onChange={onChange} onChangeComplete={onChangeComplete} />,
    );
    fireEvent.click(container.getElementsByClassName('rc-slider-mark-text')[1]);
    expect(container.getElementsByClassName('rc-slider-handle')[0]).toHaveAttribute(
      'aria-valuenow',
      '30',
    );
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(30);
    expect(onChangeComplete).toHaveBeenCalledTimes(1);
    expect(onChangeComplete).toHaveBeenCalledWith(30);
  });

  it('should support semantic classNames and styles for marks and mark', () => {
    const marks = {
      0: '0',
      30: { label: '30', style: { color: 'rgb(255, 0, 0)', left: '10%' } },
      100: '100',
    };

    const { container } = render(
      <Slider
        range
        value={[0, 30]}
        marks={marks}
        classNames={{ marks: 'custom-marks', mark: 'custom-mark' }}
        styles={{
          marks: { fontSize: 20 },
          mark: { color: 'rgb(0, 0, 255)', fontWeight: 'bold', left: '99%', transform: 'none' },
        }}
      />,
    );

    const marksNode = container.querySelector('.rc-slider-mark');
    expect(marksNode).toHaveClass('custom-marks');
    expect(marksNode).toHaveStyle({ fontSize: '20px' });

    const markTexts = container.querySelectorAll('.rc-slider-mark-text');
    expect(markTexts).toHaveLength(3);
    markTexts.forEach((node) => {
      expect(node).toHaveClass('custom-mark');
      expect(node).toHaveStyle({ fontWeight: 'bold' });
    });

    // Active state is kept alongside semantic className
    expect(markTexts[0]).toHaveClass('rc-slider-mark-text-active');
    expect(markTexts[1]).toHaveClass('rc-slider-mark-text-active');
    expect(markTexts[2]).not.toHaveClass('rc-slider-mark-text-active');

    // Positioning is kept over semantic styles
    expect(markTexts[0]).toHaveStyle({
      left: '0%',
      transform: 'translateX(-50%)',
      color: 'rgb(0, 0, 255)',
    });
    expect(markTexts[2]).toHaveStyle({
      left: '100%',
      transform: 'translateX(-50%)',
      color: 'rgb(0, 0, 255)',
    });

    // Per mark style has the highest priority
    expect(markTexts[1]).toHaveStyle({ color: 'rgb(255, 0, 0)', left: '10%' });
  });

  it('should keep vertical positioning with semantic mark styles', () => {
    const { container } = render(
      <Slider
        vertical
        marks={{ 20: '20' }}
        styles={{ mark: { bottom: 0, color: 'rgb(0, 128, 0)' } }}
      />,
    );
    const markText = container.querySelector('.rc-slider-mark-text');
    expect(markText).toHaveStyle({
      bottom: '20%',
      transform: 'translateY(50%)',
      color: 'rgb(0, 128, 0)',
    });
  });

  // TODO: not implement yet
  // zombieJ: since this test leave years but not implement. Could we remove this?
  // xit('should select correct value while click on marks in Ranger', () => {
  //   const rangeWrapper = render(<Range marks={marks} />);
  //   const rangeMark = rangeWrapper.find('.rc-slider-mark-text').at(1);
  //   rangeMark.simulate('mousedown', {
  //     type: 'mousedown',
  //     target: rangeMark,
  //     pageX: 25,
  //     button: 0,
  //     stopPropagation() {},
  //     preventDefault() {},
  //   });
  //   expect(rangeWrapper.state('bounds')).toBe([0, 30]);
  // });
});
