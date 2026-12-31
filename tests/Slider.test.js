import '@testing-library/jest-dom';
import { act, createEvent, fireEvent, render } from '@testing-library/react';
import { clsx } from 'clsx';
import { KeyCode as keyCode, spyElementPrototypes } from '@rc-component/util';
import React from 'react';
import { flushSync } from 'react-dom';
import Slider from '../src/Slider';

describe('Slider', () => {
  beforeAll(() => {
    spyElementPrototypes(HTMLElement, {
      getBoundingClientRect: () => ({
        top: 0,
        bottom: 100,
        left: 0,
        right: 100,
        width: 100,
        height: 100,
      }),
    });
  });

  it('should render Slider with correct DOM structure', () => {
    const { asFragment } = render(<Slider />);
    expect(asFragment().firstChild).toMatchSnapshot();
  });

  it('should render Slider with value correctly', () => {
    const { container } = render(<Slider value={50} />);
    expect(container.getElementsByClassName('rc-slider-handle')[0]).toHaveStyle({ left: '50%' });
    expect(container.getElementsByClassName('rc-slider-track')[0]).toHaveStyle({
      left: '0%',
      width: '50%',
    });
  });

  it('resets the handle and track when min reaches max', () => {
    const { container, rerender } = render(<Slider min={0} max={10} value={5} />);
    const handle = container.querySelector('.rc-slider-handle');
    const track = container.querySelector('.rc-slider-track');
    expect(handle).toHaveStyle({ left: '50%' });
    expect(track).toHaveStyle({ width: '50%' });

    rerender(<Slider min={10} max={10} value={5} />);
    expect(handle).toHaveStyle({ left: '0%' });
    expect(track).toHaveStyle({ left: '0%', width: '0%' });

    rerender(<Slider min={0} max={10} value={5} />);
    expect(handle).toHaveStyle({ left: '50%' });
    expect(track).toHaveStyle({ width: '50%' });
  });

  it('should render Slider correctly where value > startPoint', () => {
    const { container } = render(<Slider value={50} startPoint={20} />);
    expect(container.getElementsByClassName('rc-slider-handle')[0]).toHaveStyle({ left: '50%' });
    expect(container.getElementsByClassName('rc-slider-track')[0]).toHaveStyle({
      left: '20%',
      width: '30%',
    });
  });

  it('should render Slider correctly where value < startPoint', () => {
    const { container } = render(<Slider value={40} startPoint={60} />);
    expect(container.getElementsByClassName('rc-slider-handle')[0]).toHaveStyle({ left: '40%' });
    expect(container.getElementsByClassName('rc-slider-track')[0]).toHaveStyle({
      left: '40%',
      width: '20%',
    });
  });

  it('should render reverse Slider with value correctly', () => {
    const { container } = render(<Slider value={50} reverse />);
    expect(container.getElementsByClassName('rc-slider-handle')[0]).toHaveStyle({ right: '50%' });
    expect(container.getElementsByClassName('rc-slider-track')[0]).toHaveStyle({
      right: '0%',
      width: '50%',
    });
  });

  it('should render reverse Slider correctly where value > startPoint', () => {
    const { container } = render(<Slider value={50} startPoint={20} reverse />);
    expect(container.getElementsByClassName('rc-slider-handle')[0]).toHaveStyle({ right: '50%' });
    expect(container.getElementsByClassName('rc-slider-track')[0]).toHaveStyle({
      right: '20%',
      width: '30%',
    });
  });

  it('should render reverse Slider correctly where value < startPoint', () => {
    const { container } = render(<Slider value={30} startPoint={50} reverse />);
    expect(container.getElementsByClassName('rc-slider-handle')[0]).toHaveStyle({ right: '30%' });
    expect(container.getElementsByClassName('rc-slider-track')[0]).toHaveStyle({
      right: '30%',
      width: '20%',
    });
  });

  it('should render reverse Slider with marks correctly', () => {
    const marks = { 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10' };
    const { container } = render(<Slider value={0} marks={marks} min={5} max={10} reverse />);
    expect(container.getElementsByClassName('rc-slider-mark-text')[0]).toHaveStyle({ right: '0%' });
  });

  it('should render Slider without handle if value is null', () => {
    const { asFragment } = render(<Slider value={null} />);
    expect(asFragment().firstChild).toMatchSnapshot();
  });

  it('should allow tabIndex to be set on Handle via Slider', () => {
    const { container } = render(<Slider tabIndex={1} />);
    expect(container.getElementsByClassName('rc-slider-handle')[0]).toHaveAttribute(
      'tabIndex',
      '1',
    );
  });

  it('should allow tabIndex to be set on Handle via Slider and be equal null', () => {
    const { container } = render(<Slider tabIndex={null} />);
    expect(container.getElementsByClassName('rc-slider-handle')[0]).not.toHaveAttribute('tabIndex');
  });

  it('increases the value when key "up" is pressed', () => {
    const onChange = jest.fn();
    const { container } = render(<Slider defaultValue={50} onChange={onChange} />);

    fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[0], {
      keyCode: keyCode.UP,
    });

    expect(onChange).toHaveBeenCalledWith(51);
  });

  it('decreases the value for reverse-vertical when key "up" is pressed', () => {
    const onChange = jest.fn();
    const { container } = render(<Slider defaultValue={50} onChange={onChange} reverse vertical />);

    fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[0], {
      keyCode: keyCode.UP,
    });

    expect(onChange).toHaveBeenCalledWith(49);
  });

  it('increases the value when key "right" is pressed', () => {
    const onChange = jest.fn();
    const { container } = render(<Slider defaultValue={50} onChange={onChange} />);

    fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[0], {
      keyCode: keyCode.RIGHT,
    });

    expect(onChange).toHaveBeenCalledWith(51);
  });

  it('it should trigger onAfterChange when key pressed', () => {
    const onAfterChange = jest.fn();
    const { container } = render(<Slider defaultValue={50} onChangeComplete={onAfterChange} />);

    fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[0], {
      keyCode: keyCode.RIGHT,
    });

    expect(onAfterChange).not.toHaveBeenCalled();

    fireEvent.keyUp(container.getElementsByClassName('rc-slider-handle')[0], {
      keyCode: keyCode.RIGHT,
    });

    expect(onAfterChange).toHaveBeenCalled();
  });

  it('decreases the value for reverse-horizontal when key "right" is pressed', () => {
    const onChange = jest.fn();
    const { container } = render(<Slider defaultValue={50} reverse onChange={onChange} />);

    fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[0], {
      keyCode: keyCode.RIGHT,
    });

    expect(onChange).toHaveBeenCalledWith(49);
  });

  it('increases the value when key "page up" is pressed, by a factor 2', () => {
    const onChange = jest.fn();
    const { container } = render(<Slider defaultValue={50} onChange={onChange} />);

    fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[0], {
      keyCode: keyCode.PAGE_UP,
    });

    expect(onChange).toHaveBeenCalledWith(52);
  });

  it('decreases the value when key "down" is pressed', () => {
    const onChange = jest.fn();
    const { container } = render(<Slider defaultValue={50} onChange={onChange} />);

    fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[0], {
      keyCode: keyCode.DOWN,
    });

    expect(onChange).toHaveBeenCalledWith(49);
  });

  it('decreases the value when key "left" is pressed', () => {
    const onChange = jest.fn();
    const onChangeComplete = jest.fn();
    const { container } = render(
      <Slider defaultValue={50} onChange={onChange} onChangeComplete={onChangeComplete} />,
    );

    fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[0], {
      keyCode: keyCode.LEFT,
    });

    expect(onChange).toHaveBeenCalledWith(49);
    expect(onChangeComplete).not.toHaveBeenCalled();

    fireEvent.keyUp(container.getElementsByClassName('rc-slider-handle')[0], {
      keyCode: keyCode.LEFT,
    });

    expect(onChangeComplete).toHaveBeenCalled();
  });

  it('it should work fine when arrow key is pressed', () => {
    const onChange = jest.fn();
    const { container } = render(<Slider range defaultValue={[20, 50]} onChange={onChange} />);

    fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[1], {
      keyCode: keyCode.LEFT,
    });
    expect(onChange).toHaveBeenCalledWith([20, 49]);

    fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[1], {
      keyCode: keyCode.RIGHT,
    });
    expect(onChange).toHaveBeenCalledWith([20, 50]);

    fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[1], {
      keyCode: keyCode.UP,
    });
    expect(onChange).toHaveBeenCalledWith([20, 51]);

    fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[1], {
      keyCode: keyCode.DOWN,
    });
    expect(onChange).toHaveBeenCalledWith([20, 50]);
  });

  it('decreases the value when key "page down" is pressed, by a factor 2', () => {
    const onChange = jest.fn();
    const { container } = render(<Slider defaultValue={50} onChange={onChange} />);

    fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[0], {
      keyCode: keyCode.PAGE_DOWN,
    });

    expect(onChange).toHaveBeenCalledWith(48);
  });

  it('sets the value to minimum when key "home" is pressed', () => {
    const onChange = jest.fn();
    const { container } = render(<Slider defaultValue={50} onChange={onChange} />);

    fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[0], {
      keyCode: keyCode.HOME,
    });

    expect(onChange).toHaveBeenCalledWith(0);
  });

  it('sets the value to maximum when the key "end" is pressed', () => {
    const onChange = jest.fn();
    const { container } = render(<Slider defaultValue={50} onChange={onChange} />);

    fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[0], {
      keyCode: keyCode.END,
    });

    expect(onChange).toHaveBeenCalledWith(100);
  });

  describe('when component has fixed values', () => {
    it('increases the value when key "up" is pressed', () => {
      const onChange = jest.fn();
      const { container } = render(
        <Slider
          min={20}
          defaultValue={40}
          marks={{ 20: 20, 40: 40, 100: 100 }}
          step={null}
          onChange={onChange}
        />,
      );
      fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[0], {
        keyCode: keyCode.UP,
      });
      expect(onChange).toHaveBeenCalledWith(100);
    });

    it('increases the value when key "right" is pressed', () => {
      const onChange = jest.fn();
      const { container } = render(
        <Slider
          min={20}
          defaultValue={40}
          marks={{ 20: 20, 40: 40, 100: 100 }}
          step={null}
          onChange={onChange}
        />,
      );
      fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[0], {
        keyCode: keyCode.RIGHT,
      });
      expect(onChange).toHaveBeenCalledWith(100);
    });

    it('decreases the value when key "down" is pressed', () => {
      const onChange = jest.fn();
      const { container } = render(
        <Slider
          min={20}
          defaultValue={40}
          marks={{ 20: 20, 40: 40, 100: 100 }}
          step={null}
          onChange={onChange}
        />,
      );
      fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[0], {
        keyCode: keyCode.DOWN,
      });
      expect(onChange).toHaveBeenCalledWith(20);
    });

    it('decreases the value when key "left" is pressed', () => {
      const onChange = jest.fn();
      const { container } = render(
        <Slider
          min={20}
          defaultValue={40}
          marks={{ 20: 20, 40: 40, 100: 100 }}
          step={null}
          onChange={onChange}
        />,
      );
      fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[0], {
        keyCode: keyCode.LEFT,
      });
      expect(onChange).toHaveBeenCalledWith(20);
    });

    it('sets the value to minimum when key "home" is pressed', () => {
      const onChange = jest.fn();
      const { container } = render(
        <Slider
          min={20}
          defaultValue={100}
          marks={{ 20: 20, 40: 40, 100: 100 }}
          step={null}
          onChange={onChange}
        />,
      );
      fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[0], {
        keyCode: keyCode.HOME,
      });
      expect(onChange).toHaveBeenCalledWith(20);
    });

    it('sets the value to maximum when the key "end" is pressed', () => {
      const onChange = jest.fn();
      const { container } = render(
        <Slider
          min={20}
          defaultValue={20}
          marks={{ 20: 20, 40: 40, 100: 100 }}
          step={null}
          onChange={onChange}
        />,
      );
      fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[0], {
        keyCode: keyCode.END,
      });
      expect(onChange).toHaveBeenCalledWith(100);
    });
  });

  it('keyboard mix with step & marks', () => {
    const onChange = jest.fn();

    // [0], 3, 7, 10
    const { container } = render(
      <Slider
        min={0}
        max={10}
        step={10}
        defaultValue={0}
        marks={{ 3: 3, 7: 7 }}
        onChange={onChange}
      />,
    );
    const handler = container.getElementsByClassName('rc-slider-handle')[0];

    // 0, [3], 7, 10
    fireEvent.keyDown(handler, { keyCode: keyCode.UP });
    expect(onChange).toHaveBeenCalledWith(3);

    // 0, 3, [7], 10
    onChange.mockReset();
    fireEvent.keyDown(handler, { keyCode: keyCode.UP });
    expect(onChange).toHaveBeenCalledWith(7);

    // 0, 3, 7, [10]
    onChange.mockReset();
    fireEvent.keyDown(handler, { keyCode: keyCode.UP });
    expect(onChange).toHaveBeenCalledWith(10);

    // 0, 3, 7, [10]
    onChange.mockReset();
    fireEvent.keyDown(handler, { keyCode: keyCode.UP });
    expect(onChange).not.toHaveBeenCalled();

    // 0, 3, [7], 10
    onChange.mockReset();
    fireEvent.keyDown(handler, { keyCode: keyCode.DOWN });
    expect(onChange).toHaveBeenCalledWith(7);

    // 0, [3], 7, 10
    onChange.mockReset();
    fireEvent.keyDown(handler, { keyCode: keyCode.DOWN });
    expect(onChange).toHaveBeenCalledWith(3);

    // [0], 3, 7, 10
    onChange.mockReset();
    fireEvent.keyDown(handler, { keyCode: keyCode.DOWN });
    expect(onChange).toHaveBeenCalledWith(0);

    // [0], 3, 7, 10
    onChange.mockReset();
    fireEvent.keyDown(handler, { keyCode: keyCode.DOWN });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('sets aria-label on the handle', () => {
    const { container } = render(<Slider ariaLabelForHandle="Some Label" />);
    expect(container.getElementsByClassName('rc-slider-handle')[0]).toHaveAttribute(
      'aria-label',
      'Some Label',
    );
  });

  it('sets aria-labelledby on the handle', () => {
    const { container } = render(<Slider ariaLabelledByForHandle="some_id" />);
    expect(container.getElementsByClassName('rc-slider-handle')[0]).toHaveAttribute(
      'aria-labelledby',
      'some_id',
    );
  });

  it('sets aria-describedby on the handle', () => {
    const { container } = render(<Slider ariaDescribedByForHandle="some_description" />);
    expect(container.getElementsByClassName('rc-slider-handle')[0]).toHaveAttribute(
      'aria-describedby',
      'some_description',
    );
  });

  it('sets aria-required on the handle', () => {
    const { container } = render(<Slider ariaRequired={true} />);
    expect(container.getElementsByClassName('rc-slider-handle')[0]).toHaveAttribute(
      'aria-required',
      'true',
    );
  });

  it('sets aria-invalid on the handle', () => {
    const { container } = render(<Slider ariaInvalid={true} />);
    expect(container.getElementsByClassName('rc-slider-handle')[0]).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });

  it('does not set aria-invalid by default', () => {
    const { container } = render(<Slider />);
    expect(container.getElementsByClassName('rc-slider-handle')[0]).not.toHaveAttribute(
      'aria-invalid',
    );
  });

  it('sets aria-valuetext on the handle', () => {
    const { container } = render(
      <Slider
        min={0}
        max={5}
        defaultValue={3}
        ariaValueTextFormatterForHandle={(value) => `${value} of something`}
      />,
    );
    const handle = container.getElementsByClassName('rc-slider-handle')[0];
    expect(handle).toHaveAttribute('aria-valuetext', '3 of something');

    fireEvent.keyDown(handle, { keyCode: keyCode.RIGHT });
    expect(handle).toHaveAttribute('aria-valuetext', '4 of something');
  });

  describe('focus & blur', () => {
    it('does not scroll the page when focusing a handle from a track press', () => {
      const { container } = render(<Slider defaultValue={25} />);
      const slider = container.querySelector('.rc-slider');
      const handle = container.querySelector('.rc-slider-handle');
      const focus = jest.spyOn(handle, 'focus');

      fireEvent.mouseDown(slider, { clientX: 50, clientY: 0 });

      expect(focus).toHaveBeenCalledTimes(1);
      expect(focus).toHaveBeenCalledWith({ preventScroll: true });
      expect(handle).toHaveFocus();

      fireEvent.mouseUp(slider, { clientX: 50, clientY: 0 });

      expect(focus).toHaveBeenCalledTimes(2);
      expect(focus).toHaveBeenLastCalledWith({ preventScroll: true });
      expect(handle).toHaveFocus();
    });

    it('focuses the handle without options after a keyboard change', () => {
      const { container } = render(<Slider defaultValue={25} />);
      const handle = container.querySelector('.rc-slider-handle');
      const focus = jest.spyOn(handle, 'focus');

      fireEvent.keyDown(handle, { keyCode: keyCode.RIGHT });

      expect(focus).toHaveBeenCalledTimes(1);
      expect(focus).toHaveBeenCalledWith();
      expect(handle).toHaveFocus();
    });

    it('focus', () => {
      const handleFocus = jest.fn();
      const { container, unmount } = render(
        <Slider min={0} max={10} defaultValue={0} onFocus={handleFocus} />,
      );
      container.getElementsByClassName('rc-slider-handle')[0].focus();
      expect(handleFocus).toHaveBeenCalled();

      unmount();
    });

    it('blur', () => {
      const handleBlur = jest.fn();
      const { container, unmount } = render(
        <Slider min={0} max={10} defaultValue={0} onBlur={handleBlur} />,
      );
      container.getElementsByClassName('rc-slider-handle')[0].focus();
      container.getElementsByClassName('rc-slider-handle')[0].blur();
      expect(handleBlur).toHaveBeenCalled();

      unmount();
    });

    it('ref focus & blur', () => {
      const onFocus = jest.fn();
      const onBlur = jest.fn();
      const ref = React.createRef();
      const { container } = render(<Slider ref={ref} onFocus={onFocus} onBlur={onBlur} />);
      const focus = jest.spyOn(container.querySelector('.rc-slider-handle'), 'focus');

      act(() => ref.current.focus());
      expect(focus).toHaveBeenCalledTimes(1);
      expect(focus).toHaveBeenCalledWith();
      expect(onFocus).toHaveBeenCalled();

      ref.current.blur();
      expect(onBlur).toHaveBeenCalled();
    });

    it('blurs only the slider handle in its own document', () => {
      const frame = document.body.appendChild(document.createElement('iframe'));
      const doc = frame.contentDocument;
      const container = doc.body.appendChild(doc.createElement('div'));
      const other = doc.body.appendChild(doc.createElement('button'));
      const ref = React.createRef();
      const { unmount } = render(<Slider ref={ref} />, { container });

      try {
        const handle = container.querySelector('.rc-slider-handle');
        act(() => ref.current.focus());
        expect(doc.activeElement).toBe(handle);
        act(() => ref.current.blur());
        expect(doc.activeElement).not.toBe(handle);

        other.focus();
        ref.current.blur();
        expect(doc.activeElement).toBe(other);
      } finally {
        unmount();
        frame.remove();
      }
    });
  });

  it('should not be out of range when value is null', () => {
    const { container, rerender } = render(<Slider value={null} min={1} max={10} />);
    expect(container.getElementsByClassName('rc-slider-track')).toHaveLength(0);

    rerender(<Slider value={0} min={1} max={10} />);
    expect(container.getElementsByClassName('rc-slider-track')).toHaveLength(1);
  });

  it('should not change null value when disabled', () => {
    const onChange = jest.fn();
    const { container } = render(<Slider value={null} disabled onChange={onChange} />);

    fireEvent.mouseDown(container.querySelector('.rc-slider'), {
      clientX: 20,
    });

    expect(onChange).not.toHaveBeenCalled();
    expect(container.getElementsByClassName('rc-slider-track')).toHaveLength(0);
  });

  describe('click slider to change value', () => {
    it('ltr', () => {
      const onChange = jest.fn();
      const { container } = render(<Slider onChange={onChange} />);
      fireEvent.mouseDown(container.querySelector('.rc-slider'), {
        clientX: 20,
      });

      expect(onChange).toHaveBeenCalledWith(20);
    });

    it('rtl', () => {
      const onChange = jest.fn();
      const { container } = render(<Slider onChange={onChange} reverse />);
      fireEvent.mouseDown(container.querySelector('.rc-slider'), {
        clientX: 20,
      });

      expect(onChange).toHaveBeenCalledWith(80);
    });

    it('btt', () => {
      const onChange = jest.fn();
      const { container } = render(<Slider onChange={onChange} vertical />);
      fireEvent.mouseDown(container.querySelector('.rc-slider'), {
        clientY: 93,
      });

      expect(onChange).toHaveBeenCalledWith(7);
    });

    it('ttb', () => {
      const onChange = jest.fn();
      const { container } = render(<Slider onChange={onChange} vertical reverse />);
      fireEvent.mouseDown(container.querySelector('.rc-slider'), {
        clientY: 93,
      });

      expect(onChange).toHaveBeenCalledWith(93);
    });

    it('null value click to become 2 values', () => {
      const onChange = jest.fn();
      const { container } = render(<Slider defaultValue={null} range onChange={onChange} />);
      fireEvent.mouseDown(container.querySelector('.rc-slider'), {
        clientX: 20,
      });

      expect(onChange).toHaveBeenCalledWith([20, 20]);
    });

    it('should call onBeforeChange, onChange, and onAfterChange', () => {
      const onBeforeChange = jest.fn();
      const onChange = jest.fn();
      const onAfterChange = jest.fn();
      const { container } = render(
        <Slider
          onBeforeChange={onBeforeChange}
          onChange={onChange}
          onChangeComplete={onAfterChange}
        />,
      );
      fireEvent.mouseDown(container.querySelector('.rc-slider'), {
        clientX: 20,
      });

      expect(onBeforeChange).toHaveBeenCalledWith(20);
      expect(onChange).toHaveBeenCalledWith(20);
      expect(onAfterChange).not.toHaveBeenCalled();
      fireEvent.mouseUp(container.querySelector('.rc-slider'), {
        clientX: 20,
      });
      expect(onAfterChange).toHaveBeenCalledWith(20);
    });
  });

  it('autoFocus', () => {
    const onFocus = jest.fn();
    render(<Slider autoFocus onFocus={onFocus} />);

    expect(onFocus).toHaveBeenCalled();
  });

  it('custom handle', () => {
    const { container } = render(
      <Slider
        handleRender={(node) =>
          React.cloneElement(node, { className: clsx(node.props.className, 'custom-handle') })
        }
      />,
    );

    expect(container.querySelector('.custom-handle')).toBeTruthy();
  });

  // https://github.com/ant-design/ant-design/issues/34020
  it('max value not align with step', () => {
    const onChange = jest.fn();
    const { container } = render(
      <Slider min={0.5} max={2} step={1} defaultValue={1.5} onChange={onChange} />,
    );
    fireEvent.keyDown(container.querySelector('.rc-slider-handle'), { keyCode: keyCode.RIGHT });

    expect(onChange).toHaveBeenCalledWith(2);
    expect(container.querySelector('.rc-slider-handle').style.left).toBe('100%');
  });

  it('ignores out-of-range steps when aligning with max', () => {
    const { getByRole } = render(<Slider min={-10} max={1} step={6} value={0} />);
    const handle = getByRole('slider');
    expect(handle).toHaveAttribute('aria-valuenow', '1');
    expect(handle).toHaveStyle({ left: '100%' });
  });

  it('ignores out-of-range steps when aligning with a zero mark', () => {
    const { getByRole } = render(
      <Slider min={-10} max={1} step={6} marks={{ 0: 'Neutral' }} value={0} />,
    );
    expect(getByRole('slider')).toHaveAttribute('aria-valuenow', '0');
  });

  it('not show decimal', () => {
    const onChange = jest.fn();
    const { container } = render(
      <Slider min={0} max={1} step={0.01} defaultValue={0.81} onChange={onChange} />,
    );
    fireEvent.keyDown(container.querySelector('.rc-slider-handle'), { keyCode: keyCode.RIGHT });
    expect(onChange).toHaveBeenCalledWith(0.82);
  });

  it('onAfterChange should return number', () => {
    const onAfterChange = jest.fn();
    const { container } = render(<Slider onChangeComplete={onAfterChange} />);
    fireEvent.mouseDown(container.querySelector('.rc-slider'), {
      clientX: 20,
    });
    expect(onAfterChange).not.toHaveBeenCalled();
    fireEvent.mouseUp(container.querySelector('.rc-slider'), {
      clientX: 20,
    });
    expect(onAfterChange).toHaveBeenCalledWith(20);
  });

  it('completes with the last move when the mouse is released before render', () => {
    const onChange = jest.fn();
    const onChangeComplete = jest.fn();
    const { getByRole } = render(
      <Slider defaultValue={20} onChange={onChange} onChangeComplete={onChangeComplete} />,
    );
    const handle = getByRole('slider');
    fireEvent.mouseDown(handle, { clientX: 20 });
    fireEvent.mouseMove(document, { clientX: 40 });
    act(() => {
      fireEvent.mouseMove(document, { clientX: 60 });
      fireEvent.mouseUp(document);
    });

    expect(onChange).toHaveBeenLastCalledWith(60);
    expect(handle).toHaveAttribute('aria-valuenow', '60');
    expect(onChangeComplete.mock.calls).toEqual([[60]]);
  });

  it('completes the first rail click before an initially empty slider renders its handle', () => {
    const onChangeComplete = jest.fn();
    const { container, getByRole } = render(
      <Slider defaultValue={null} onChangeComplete={onChangeComplete} />,
    );
    act(() => {
      fireEvent.mouseDown(container.querySelector('.rc-slider-rail'), { clientX: 60 });
      fireEvent.mouseUp(document);
    });

    expect(getByRole('slider')).toHaveAttribute('aria-valuenow', '60');
    expect(onChangeComplete.mock.calls).toEqual([[60]]);
  });

  it('keeps a fixed controlled value when a move and release are batched', () => {
    const onChangeComplete = jest.fn();
    const { getByRole } = render(<Slider value={20} onChangeComplete={onChangeComplete} />);
    fireEvent.mouseDown(getByRole('slider'), { clientX: 20 });
    act(() => {
      fireEvent.mouseMove(document, { clientX: 60 });
      fireEvent.mouseUp(document);
    });

    expect(onChangeComplete.mock.calls).toEqual([[20]]);
  });

  it('truncates an insertion to the fixed handle count on immediate release', () => {
    const onChangeComplete = jest.fn();
    const { container } = render(
      <Slider
        range={{ editable: true }}
        count={1}
        defaultValue={[20, 60]}
        onChangeComplete={onChangeComplete}
      />,
    );
    act(() => {
      fireEvent.mouseDown(container.querySelector('.rc-slider-rail'), { clientX: 80 });
      fireEvent.mouseUp(document);
    });

    expect(onChangeComplete.mock.calls).toEqual([[[20, 60]]]);
  });

  it.each([
    { action: 'takes', from: undefined, to: 17, expected: 17 },
    { action: 'releases', from: 20, to: undefined, expected: 60 },
  ])('reports $expected when a parent $action control mid-drag', ({ from, to, expected }) => {
    const onChangeComplete = jest.fn();
    function Parent() {
      const [value, setValue] = React.useState(from);
      return (
        <Slider
          defaultValue={from === undefined ? 20 : undefined}
          value={value}
          onChange={() => flushSync(() => setValue(to))}
          onChangeComplete={onChangeComplete}
        />
      );
    }
    const { getByRole } = render(<Parent />);
    const handle = getByRole('slider');
    fireEvent.mouseDown(handle, { clientX: 20 });
    act(() => {
      fireEvent.mouseMove(document, { clientX: 60 });
      fireEvent.mouseUp(document);
    });

    expect(handle).toHaveAttribute('aria-valuenow', String(expected));
    expect(onChangeComplete.mock.calls).toEqual([[expected]]);
  });

  it('uses the displayed value when a parent releases control before mouseup', () => {
    const done = jest.fn();
    const { getByRole, rerender } = render(<Slider value={20} onChangeComplete={done} />);
    fireEvent.mouseDown(getByRole('slider'), { clientX: 20 });
    fireEvent.mouseMove(document, { clientX: 60 });
    rerender(<Slider onChangeComplete={done} />);
    const displayed = Number(getByRole('slider').getAttribute('aria-valuenow'));
    fireEvent.mouseUp(document);

    expect(done.mock.calls).toEqual([[displayed]]);
  });

  it('tracks mouse drags in the slider document and cleans up on unmount', () => {
    const frame = document.body.appendChild(document.createElement('iframe'));
    const doc = frame.contentDocument;
    const container = doc.body.appendChild(doc.createElement('div'));
    const onChange = jest.fn();
    const onChangeComplete = jest.fn();
    const { unmount } = render(
      <Slider defaultValue={50} onChange={onChange} onChangeComplete={onChangeComplete} />,
      { container },
    );
    const slider = container.querySelector('.rc-slider');
    slider.getBoundingClientRect = () => ({ width: 100, height: 100 });
    const handle = container.querySelector('.rc-slider-handle');

    try {
      fireEvent.mouseDown(handle, { clientX: 50 });
      fireEvent.mouseMove(document.body, { clientX: 90 });
      expect(onChange).not.toHaveBeenCalled();
      fireEvent.mouseMove(doc.body, { clientX: 70 });
      fireEvent.mouseUp(doc.body);
      expect(onChange).toHaveBeenCalledWith(70);
      expect(onChangeComplete).toHaveBeenCalledWith(70);

      fireEvent.mouseDown(handle, { clientX: 70 });
      unmount();
      fireEvent.mouseUp(doc.body);
      expect(onChangeComplete).toHaveBeenCalledTimes(1);
    } finally {
      unmount();
      frame.remove();
    }
  });

  it('should finish dragging when a parent stops mouseup propagation', () => {
    const onChange = jest.fn();
    const onChangeComplete = jest.fn();
    const onParentMouseUp = jest.fn((event) => event.stopPropagation());
    const { container, getByTestId } = render(
      <div data-testid="parent" onMouseUp={onParentMouseUp}>
        <Slider defaultValue={50} onChange={onChange} onChangeComplete={onChangeComplete} />
      </div>,
    );
    const handle = container.querySelector('.rc-slider-handle');

    fireEvent.mouseDown(handle, { clientX: 50 });
    const firstMove = createEvent.mouseMove(document, { clientX: 60 });
    fireEvent(document, firstMove);
    expect(onChange).toHaveBeenCalled();
    const lastDraggedValue = onChange.mock.calls[onChange.mock.calls.length - 1][0];

    onChange.mockClear();
    fireEvent.mouseUp(getByTestId('parent'));
    expect(onParentMouseUp.mock.calls[0][0].defaultPrevented).toBe(false);
    expect(onChangeComplete).toHaveBeenCalledWith(lastDraggedValue);

    const moveAfterRelease = createEvent.mouseMove(document, { clientX: 70 });
    fireEvent(document, moveAfterRelease);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('should finish dragging when a touch is cancelled', () => {
    const onChange = jest.fn();
    const onChangeComplete = jest.fn();
    const { getByRole } = render(
      <Slider defaultValue={50} onChange={onChange} onChangeComplete={onChangeComplete} />,
    );
    const handle = getByRole('slider');

    fireEvent.touchStart(handle, { targetTouches: [{ pageX: 50, pageY: 0 }] });
    fireEvent.touchMove(handle, { targetTouches: [{ pageX: 60, pageY: 0 }] });
    expect(handle).toHaveClass('rc-slider-handle-dragging');
    expect(onChange).toHaveBeenLastCalledWith(60);

    fireEvent.touchCancel(handle);
    expect(handle).not.toHaveClass('rc-slider-handle-dragging');
    expect(onChangeComplete).toHaveBeenCalledWith(60);

    onChange.mockClear();
    fireEvent.touchMove(handle, { targetTouches: [{ pageX: 70, pageY: 0 }] });
    fireEvent.touchEnd(handle);
    expect(onChange).not.toHaveBeenCalled();
    expect(onChangeComplete).toHaveBeenCalledTimes(1);
  });

  it('should remove the touchcancel listener when unmounted during a drag', () => {
    const onChangeComplete = jest.fn();
    const { getByRole, unmount } = render(<Slider onChangeComplete={onChangeComplete} />);
    const handle = getByRole('slider');

    fireEvent.touchStart(handle, { targetTouches: [{ pageX: 0, pageY: 0 }] });
    expect(handle).toHaveClass('rc-slider-handle-dragging');
    unmount();

    fireEvent.touchCancel(handle);
    expect(onChangeComplete).not.toHaveBeenCalled();
  });

  // https://github.com/react-component/slider/pull/948
  it('could drag handler after click tracker', () => {
    const onChange = jest.fn();
    const { container } = render(<Slider onChange={onChange} />);
    fireEvent.mouseDown(container.querySelector('.rc-slider'), {
      clientX: 20,
    });
    expect(onChange).toHaveBeenLastCalledWith(20);

    // Drag
    const mouseMove = createEvent.mouseMove(document, { clientX: 100 });
    fireEvent(document, mouseMove);
    expect(onChange).toHaveBeenLastCalledWith(100);
  });

  it('should render Slider with included=false', () => {
    const { asFragment } = render(<Slider included={false} />);
    expect(asFragment().firstChild).toMatchSnapshot();
  });

  it('removes the active handle when a focused slider is cleared with null', () => {
    const activeHandleRender = jest.fn((node) => node);
    const { container, rerender } = render(
      <Slider value={20} activeHandleRender={activeHandleRender} />,
    );
    fireEvent.focus(container.querySelector('.rc-slider-handle'));
    expect(activeHandleRender).toHaveBeenCalled();

    activeHandleRender.mockClear();
    rerender(<Slider value={null} activeHandleRender={activeHandleRender} />);
    expect(container.querySelector('.rc-slider-handle')).toBeFalsy();
    expect(activeHandleRender).not.toHaveBeenCalled();
  });

  it('does not complete with undefined when the controlled value stays null', () => {
    const onChange = jest.fn();
    const onChangeComplete = jest.fn();
    const onAfterChange = jest.fn();
    const { container } = render(
      <Slider
        value={null}
        onChange={onChange}
        onChangeComplete={onChangeComplete}
        onAfterChange={onAfterChange}
      />,
    );

    const slider = container.querySelector('.rc-slider');
    fireEvent.mouseDown(slider, { clientX: 20 });
    fireEvent.mouseUp(slider);
    expect(onChange).toHaveBeenCalledWith(20);
    expect(onChangeComplete).not.toHaveBeenCalled();
    expect(onAfterChange).not.toHaveBeenCalled();
  });

  it('tipFormatter should not crash with undefined value', () => {
    [undefined, null].forEach((value) => {
      render(<Slider value={value} tooltip={{ open: true }} styles={{ tracks: {} }} />);
    });
  });
});
