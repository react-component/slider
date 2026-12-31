/* eslint-disable max-len, no-undef, react/no-string-refs, no-param-reassign, max-classes-per-file */
import '@testing-library/jest-dom';
import { createEvent, fireEvent, render } from '@testing-library/react';
import { KeyCode as keyCode, resetWarned, spyElementPrototypes } from '@rc-component/util';
import React from 'react';
import Slider from '../src';

describe('Range', () => {
  beforeAll(() => {
    spyElementPrototypes(HTMLElement, {
      getBoundingClientRect: () => ({
        width: 100,
        height: 100,
        left: 0,
        top: 0,
        bottom: 100,
        right: 100,
      }),
    });
  });

  beforeEach(() => {
    resetWarned();
  });

  it.each([1, 2])('ignores mouse button %i on the rail, handle and track', (button) => {
    const onBeforeChange = jest.fn();
    const onChange = jest.fn();
    const onChangeComplete = jest.fn();
    const { container } = render(
      <Slider
        range={{ draggableTrack: true }}
        defaultValue={[20, 60]}
        onBeforeChange={onBeforeChange}
        onChange={onChange}
        onChangeComplete={onChangeComplete}
      />,
    );
    for (const part of ['rail', 'handle', 'track']) {
      const target = container.querySelector(`.rc-slider-${part}`);
      const event = createEvent.mouseDown(target, { button, clientX: 40 });
      fireEvent(target, event);
      expect(event.defaultPrevented).toBe(false);
      fireEvent.mouseMove(document, { clientX: 50 });
      fireEvent.mouseUp(document, { button });
    }
    expect(onBeforeChange).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
    expect(onChangeComplete).not.toHaveBeenCalled();
  });

  function doMouseDown(
    container: HTMLElement,
    start: number,
    element = 'rc-slider-handle',
    skipEventCheck = false,
    index = 0,
  ) {
    const ele = container.getElementsByClassName(element)[index];
    const mouseDown = createEvent.mouseDown(ele, { clientX: start, clientY: start });

    const preventDefault = jest.fn();

    Object.defineProperties(mouseDown, {
      preventDefault: { value: preventDefault },
    });

    fireEvent.mouseEnter(ele);
    fireEvent(ele, mouseDown);

    // Should not prevent default since focus will not change
    if (!skipEventCheck) {
      expect(preventDefault).not.toHaveBeenCalled();
    }
  }

  function doMouseDrag(end: number) {
    const mouseMove = createEvent.mouseMove(document, { clientX: end, clientY: end });
    fireEvent(document, mouseMove);
  }

  function doMouseMove(
    container: HTMLElement,
    start: number,
    end: number,
    element = 'rc-slider-handle',
    index = 0,
  ) {
    doMouseDown(container, start, element, false, index);

    // Drag
    doMouseDrag(end);
  }

  function doTouchMove(
    container: HTMLElement,
    start: number,
    end: number,
    element = 'rc-slider-handle',
  ) {
    const touchStart = createEvent.touchStart(container.getElementsByClassName(element)[0], {
      touches: [{}],
      targetTouches: [{}],
    });
    (touchStart as any).targetTouches[0].pageX = start;
    fireEvent(container.getElementsByClassName(element)[0], touchStart);

    // Drag
    const touchMove = createEvent.touchMove(container.getElementsByClassName(element)[0], {
      touches: [{}],
      targetTouches: [{}],
    });
    (touchMove as any).targetTouches[0].pageX = end;
    fireEvent(container.getElementsByClassName(element)[0], touchMove);
  }

  it('leaves moves from a different touch target alone during a handle drag', () => {
    const onChange = jest.fn();
    const onChangeComplete = jest.fn();
    const { container } = render(
      <Slider defaultValue={20} onChange={onChange} onChangeComplete={onChangeComplete} />,
    );
    const handle = container.querySelector('.rc-slider-handle');
    const child = handle.appendChild(document.createElement('span'));
    const first = { identifier: 0, pageX: 20, pageY: 0 };
    const other = { identifier: 1, pageX: 50, pageY: 0 };
    fireEvent.touchStart(handle, { targetTouches: [first], changedTouches: [first] });
    const move = createEvent.touchMove(child, {
      touches: [first, other],
      targetTouches: [other],
      changedTouches: [other],
    });
    fireEvent(child, move);
    expect(move.defaultPrevented).toBe(false);
    expect(onChange).not.toHaveBeenCalled();

    const moved = { ...first, pageX: 35 };
    fireEvent.touchMove(handle, { targetTouches: [moved], changedTouches: [moved] });
    fireEvent.touchEnd(handle, { changedTouches: [moved] });
    expect(onChangeComplete.mock.calls).toEqual([[35]]);
  });

  it('does not drag a disabled first handle after pressing an empty range', () => {
    const onChange = jest.fn();
    const { container } = render(
      <Slider range defaultValue={[]} disabled={[true, false]} onChange={onChange} />,
    );
    fireEvent.mouseDown(container.querySelector('.rc-slider-rail'), { clientX: 20 });
    expect(container.querySelector('.rc-slider-handle')).toHaveAttribute('aria-disabled', 'true');
    onChange.mockClear();
    doMouseDrag(50);
    fireEvent.mouseUp(document);
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each(['same', 'other'])('keeps the first touch when a second hits the %s handle', (part) => {
    const onBeforeChange = jest.fn();
    const onChange = jest.fn();
    const onChangeComplete = jest.fn();
    const { container } = render(
      <Slider
        range
        defaultValue={[20, 60]}
        onBeforeChange={onBeforeChange}
        onChange={onChange}
        onChangeComplete={onChangeComplete}
      />,
    );
    const handles = container.querySelectorAll('.rc-slider-handle');
    const first = { identifier: 0, pageX: 20, pageY: 0 };
    const second = { identifier: 1, pageX: 60, pageY: 0 };
    const same = part === 'same';
    const target = handles[same ? 0 : 1];
    fireEvent.touchStart(handles[0], { touches: [first], targetTouches: [first] });
    fireEvent.touchStart(target, {
      touches: [first, second],
      targetTouches: same ? [first, second] : [second],
    });

    const moved = { ...first, pageX: 30 };
    fireEvent.touchMove(handles[0], {
      touches: [second, moved],
      targetTouches: same ? [second, moved] : [moved],
    });
    fireEvent.touchEnd(target, {
      changedTouches: [second],
      targetTouches: same ? [moved] : [],
      touches: [moved],
    });
    expect(onBeforeChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith([30, 60]);
    expect(onChangeComplete).not.toHaveBeenCalled();

    fireEvent.touchEnd(handles[0], { changedTouches: [moved] });
    expect(onChangeComplete).toHaveBeenCalledTimes(1);
    expect(onChangeComplete).toHaveBeenCalledWith([30, 60]);
    fireEvent.mouseMove(document, { clientX: 90 });
    fireEvent.mouseUp(document);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChangeComplete).toHaveBeenCalledTimes(1);
  });

  it.each(['handle', 'rail'])('ignores mouse events on the %s during a touch drag', (part) => {
    const onBeforeChange = jest.fn();
    const onChange = jest.fn();
    const onChangeComplete = jest.fn();
    const { container } = render(
      <Slider
        range
        defaultValue={[20, 60]}
        onBeforeChange={onBeforeChange}
        onChange={onChange}
        onChangeComplete={onChangeComplete}
      />,
    );
    const handle = container.querySelector('.rc-slider-handle');
    const first = { identifier: 0, pageX: 20, pageY: 0 };
    const moved = { ...first, pageX: 35 };
    fireEvent.touchStart(handle, { touches: [first], targetTouches: [first] });
    fireEvent.mouseDown(container.querySelector(`.rc-slider-${part}`), { clientX: 25 });
    fireEvent.mouseMove(document, { clientX: 45 });
    fireEvent.mouseUp(document);
    expect(onBeforeChange).toHaveBeenCalledTimes(1);
    expect(onChange).not.toHaveBeenCalled();
    expect(onChangeComplete).not.toHaveBeenCalled();

    fireEvent.touchMove(handle, { touches: [moved], targetTouches: [moved] });
    fireEvent.touchEnd(handle, { changedTouches: [moved] });
    fireEvent.mouseUp(document);
    expect(onChangeComplete).toHaveBeenCalledTimes(1);
    expect(onChangeComplete).toHaveBeenCalledWith([35, 60]);
  });

  it('tracks the newly pressed finger when a rejected touch stays on the handle', () => {
    const onChangeComplete = jest.fn();
    const { container } = render(<Slider defaultValue={20} onChangeComplete={onChangeComplete} />);
    const handle = container.querySelector('.rc-slider-handle');
    const first = { identifier: 0, pageX: 20, pageY: 0 };
    const held = { identifier: 1, pageX: 30, pageY: 0 };
    const next = { ...first, identifier: 2 };
    const moved = { ...next, pageX: 45 };
    fireEvent.touchStart(handle, { targetTouches: [first], changedTouches: [first] });
    fireEvent.touchStart(handle, { targetTouches: [first, held], changedTouches: [held] });
    fireEvent.touchEnd(handle, { touches: [held], changedTouches: [first] });
    fireEvent.touchStart(handle, { targetTouches: [held, next], changedTouches: [next] });
    fireEvent.touchMove(handle, { targetTouches: [held, moved], changedTouches: [moved] });
    fireEvent.touchEnd(handle, { touches: [held], changedTouches: [moved] });
    expect(onChangeComplete.mock.calls).toEqual([[20], [45]]);
  });

  it.each([
    { move: 40, completed: [40] },
    { move: 21, completed: [] },
  ])('finishes only a changed mouse drag on blur ($move)', ({ move, completed }) => {
    const onChangeComplete = jest.fn();
    const { container } = render(
      <Slider defaultValue={20} step={10} onChangeComplete={onChangeComplete} />,
    );
    const handle = container.querySelector('.rc-slider-handle');
    fireEvent.mouseDown(handle, { clientX: 20 });
    fireEvent.mouseMove(document, { clientX: move });
    fireEvent.blur(window);
    expect(onChangeComplete.mock.calls.flat()).toEqual(completed);
    fireEvent.mouseUp(document);
    fireEvent.blur(window);
    expect(onChangeComplete.mock.calls.flat()).toEqual(completed);
  });

  it('allows touch after the mouse drag loses its window', () => {
    const onChangeComplete = jest.fn();
    const { container } = render(<Slider defaultValue={20} onChangeComplete={onChangeComplete} />);
    const handle = container.querySelector('.rc-slider-handle');
    fireEvent.mouseDown(handle, { clientX: 20 });
    fireEvent.blur(window);
    expect(handle).not.toHaveClass('rc-slider-handle-dragging');

    const next = { identifier: 1, pageX: 20, pageY: 0 };
    const moved = { ...next, pageX: 40 };
    fireEvent.touchStart(handle, { targetTouches: [next], changedTouches: [next] });
    fireEvent.touchMove(handle, { targetTouches: [moved], changedTouches: [moved] });
    fireEvent.touchEnd(handle, { changedTouches: [moved] });
    expect(onChangeComplete.mock.calls).toEqual([[40]]);
  });

  it('keeps tracking the handle after a touch on its child ends', () => {
    const onChangeComplete = jest.fn();
    const { container } = render(
      <Slider
        range
        defaultValue={[20, 60]}
        handleRender={(node) => React.cloneElement(node, null, <span />)}
        onChangeComplete={onChangeComplete}
      />,
    );
    const handle = container.querySelector('.rc-slider-handle');
    const child = handle.querySelector('span');
    const first = { identifier: 0, pageX: 20, pageY: 0 };
    const second = { identifier: 1, pageX: 25, pageY: 0 };
    fireEvent.touchStart(handle, { touches: [first], targetTouches: [first] });
    fireEvent.touchStart(child, { touches: [first, second], targetTouches: [second] });
    fireEvent.touchEnd(child, { touches: [first], targetTouches: [], changedTouches: [second] });
    expect(onChangeComplete).not.toHaveBeenCalled();

    const moved = { ...first, pageX: 35 };
    fireEvent.touchMove(handle, { touches: [moved], targetTouches: [moved] });
    fireEvent.touchEnd(handle, { changedTouches: [moved] });
    expect(onChangeComplete).toHaveBeenCalledTimes(1);
    expect(onChangeComplete).toHaveBeenCalledWith([35, 60]);
  });

  it('finishes a touch even when handleRender removes the pressed child', () => {
    const onChangeComplete = jest.fn();
    const { container } = render(
      <Slider
        defaultValue={20}
        handleRender={(node, info) =>
          React.cloneElement(node, null, info.dragging ? null : <span />)
        }
        onChangeComplete={onChangeComplete}
      />,
    );
    const handle = container.querySelector('.rc-slider-handle');
    const child = handle.querySelector('span');
    const first = { identifier: 0, pageX: 20, pageY: 0 };
    fireEvent.touchStart(child, { touches: [first], targetTouches: [first] });
    expect(child.isConnected).toBe(false);
    fireEvent.touchEnd(child, { changedTouches: [first] });
    expect(onChangeComplete).toHaveBeenCalledTimes(1);
    expect(handle).not.toHaveClass('rc-slider-handle-dragging');

    const next = handle.querySelector('span');
    fireEvent.touchStart(next, { touches: [first], targetTouches: [first] });
    fireEvent.touchCancel(next, { changedTouches: [first] });
    expect(onChangeComplete).toHaveBeenCalledTimes(2);
  });

  it('accepts a new touch after hiding an active drag in Activity', () => {
    const onChangeComplete = jest.fn();
    const slider = (mode: 'visible' | 'hidden') => (
      <React.Activity mode={mode}>
        <Slider range defaultValue={[20, 60]} onChangeComplete={onChangeComplete} />
      </React.Activity>
    );
    const { container, rerender } = render(slider('visible'));
    const handle = container.querySelector('.rc-slider-handle');
    const first = { identifier: 0, pageX: 20, pageY: 0 };
    fireEvent.touchStart(handle, { touches: [first], targetTouches: [first] });
    expect(handle).toHaveClass('rc-slider-handle-dragging');
    rerender(slider('hidden'));
    rerender(slider('visible'));
    expect(handle).not.toHaveClass('rc-slider-handle-dragging');

    const next = { ...first, identifier: 1 };
    const moved = { ...next, pageX: 40 };
    fireEvent.touchStart(handle, { touches: [next], targetTouches: [next] });
    fireEvent.touchMove(handle, { touches: [moved], targetTouches: [moved] });
    fireEvent.touchEnd(handle, { changedTouches: [moved] });
    expect(onChangeComplete).toHaveBeenCalledTimes(1);
    expect(onChangeComplete).toHaveBeenCalledWith([40, 60]);
  });

  it('prevents the native default action when a touch drag ends', () => {
    const onChangeComplete = jest.fn();
    const { container } = render(
      <Slider range defaultValue={[20, 40]} onChangeComplete={onChangeComplete} />,
    );
    const handle = container.getElementsByClassName('rc-slider-handle')[0];
    const touchStart = createEvent.touchStart(handle, {
      touches: [{}],
      targetTouches: [{}],
    });
    (touchStart as any).targetTouches[0].pageX = 20;
    fireEvent(handle, touchStart);

    const touchEnd = createEvent.touchEnd(handle);
    const preventDefault = jest.fn();
    Object.defineProperty(touchEnd, 'preventDefault', { value: preventDefault });
    fireEvent(handle, touchEnd);

    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(onChangeComplete).toHaveBeenCalledWith([20, 40]);
  });

  it('does not prevent default on non-cancelable touch events', () => {
    const onChange = jest.fn();
    const onChangeComplete = jest.fn();
    const { container } = render(
      <Slider
        range
        defaultValue={[20, 40]}
        onChange={onChange}
        onChangeComplete={onChangeComplete}
      />,
    );
    const handle = container.getElementsByClassName('rc-slider-handle')[0];
    const touchStart = createEvent.touchStart(handle, {
      touches: [{}],
      targetTouches: [{}],
    });
    (touchStart as any).targetTouches[0].pageX = 20;
    fireEvent(handle, touchStart);

    // Simulate browser scrolling in progress: subsequent events are not cancelable
    const touchMove = createEvent.touchMove(handle, {
      cancelable: false,
      touches: [{}],
      targetTouches: [{}],
    });
    (touchMove as any).targetTouches[0].pageX = 50;
    const movePreventDefault = jest.fn();
    Object.defineProperty(touchMove, 'preventDefault', { value: movePreventDefault });
    fireEvent(handle, touchMove);

    expect(touchMove.cancelable).toBe(false);
    expect(movePreventDefault).not.toHaveBeenCalled();
    expect(onChange).toHaveBeenCalledWith([40, 50]);

    const touchEnd = createEvent.touchEnd(handle, { cancelable: false });
    const endPreventDefault = jest.fn();
    Object.defineProperty(touchEnd, 'preventDefault', { value: endPreventDefault });
    fireEvent(handle, touchEnd);

    expect(touchEnd.cancelable).toBe(false);
    expect(endPreventDefault).not.toHaveBeenCalled();
    expect(onChangeComplete).toHaveBeenCalledWith([40, 50]);
  });

  it('prevents default on cancelable touchmove events', () => {
    const { container } = render(<Slider range defaultValue={[20, 40]} />);
    const handle = container.getElementsByClassName('rc-slider-handle')[0];
    const touchStart = createEvent.touchStart(handle, {
      touches: [{}],
      targetTouches: [{}],
    });
    (touchStart as any).targetTouches[0].pageX = 20;
    fireEvent(handle, touchStart);

    const touchMove = createEvent.touchMove(handle, {
      touches: [{}],
      targetTouches: [{}],
    });
    (touchMove as any).targetTouches[0].pageX = 30;
    const preventDefault = jest.fn();
    Object.defineProperty(touchMove, 'preventDefault', { value: preventDefault });
    fireEvent(handle, touchMove);

    expect(touchMove.cancelable).toBe(true);
    expect(preventDefault).toHaveBeenCalledTimes(1);
  });

  it('should render Range with correct DOM structure', () => {
    const { asFragment } = render(<Slider range />);
    expect(asFragment().firstChild).toMatchSnapshot();
  });

  it('should render Multi-Range with correct DOM structure', () => {
    const { asFragment } = render(<Slider range count={3} />);
    expect(asFragment().firstChild).toMatchSnapshot();
  });

  it('should render Range with value correctly', async () => {
    const { container } = render(<Slider range value={[0, 50]} />);

    expect(container.getElementsByClassName('rc-slider-handle')[0]).toHaveStyle('left: 0%');
    expect(container.getElementsByClassName('rc-slider-handle')[1]).toHaveStyle('left: 50%');

    expect(container.getElementsByClassName('rc-slider-track')[0]).toHaveStyle(
      'left: 0%; width: 50%',
    );
  });

  it('allows an empty initial range and clearing a controlled range with null', () => {
    const { container, rerender } = render(<Slider range defaultValue={null} />);
    const handles = container.getElementsByClassName('rc-slider-handle');
    expect(handles).toHaveLength(0);

    rerender(<Slider range value={[20, 60]} />);
    expect(handles).toHaveLength(2);

    rerender(<Slider range value={null} />);
    expect(handles).toHaveLength(0);
  });

  it('should render reverse Range with value correctly', () => {
    const { container } = render(<Slider range value={[0, 50]} reverse />);

    expect(container.getElementsByClassName('rc-slider-handle')[0]).toHaveStyle('right: 0%');
    expect(container.getElementsByClassName('rc-slider-handle')[1]).toHaveStyle('right: 50%');

    expect(container.getElementsByClassName('rc-slider-track')[0]).toHaveStyle(
      'right: 0%; width: 50%',
    );
  });

  it('should render Range with tabIndex correctly', () => {
    const { container } = render(<Slider range tabIndex={[1, 2]} />);

    expect(container.getElementsByClassName('rc-slider-handle')[0]).toHaveAttribute(
      'tabIndex',
      '1',
    );
    expect(container.getElementsByClassName('rc-slider-handle')[1]).toHaveAttribute(
      'tabIndex',
      '2',
    );
  });

  it('should render Range without tabIndex (equal null) correctly', () => {
    const { container } = render(<Slider range tabIndex={[null, null] as any} />);
    expect(container.getElementsByClassName('rc-slider-handle')[0]).not.toHaveAttribute('tabIndex');
    expect(container.getElementsByClassName('rc-slider-handle')[1]).not.toHaveAttribute('tabIndex');
  });

  it('it should trigger onAfterChange when key pressed', () => {
    const onAfterChange = jest.fn();
    const { container } = render(
      <Slider range defaultValue={[20, 50]} onChangeComplete={onAfterChange} />,
    );

    fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[1], {
      keyCode: keyCode.RIGHT,
    });
    expect(onAfterChange).not.toHaveBeenCalled();

    fireEvent.keyUp(container.getElementsByClassName('rc-slider-handle')[1], {
      keyCode: keyCode.RIGHT,
    });

    expect(onAfterChange).toHaveBeenCalled();
  });

  it('should not change value from keyboard events when disabled', () => {
    const onAfterChange = jest.fn();
    const { container } = render(
      <Slider range keyboard={false} defaultValue={[20, 50]} onChangeComplete={onAfterChange} />,
    );

    fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[1], {
      keyCode: keyCode.RIGHT,
    });

    expect(onAfterChange).not.toHaveBeenCalled();
  });

  it('should render Multi-Range with value correctly', () => {
    const { container } = render(<Slider range count={3} value={[0, 25, 50, 75]} />);

    expect(container.getElementsByClassName('rc-slider-handle')[0]).toHaveStyle('left: 0%');
    expect(container.getElementsByClassName('rc-slider-handle')[1]).toHaveStyle('left: 25%');
    expect(container.getElementsByClassName('rc-slider-handle')[2]).toHaveStyle('left: 50%');
    expect(container.getElementsByClassName('rc-slider-handle')[3]).toHaveStyle('left: 75%');

    expect(container.getElementsByClassName('rc-slider-track')[0]).toHaveStyle(
      'left: 0%; width: 25%',
    );

    expect(container.getElementsByClassName('rc-slider-track')[1]).toHaveStyle(
      'left: 25%; width: 25%',
    );

    expect(container.getElementsByClassName('rc-slider-track')[2]).toHaveStyle(
      'left: 50%; width: 25%',
    );
  });

  it('should update Range correctly in controlled model', () => {
    const { container, rerender } = render(<Slider range value={[2, 4, 6]} />);
    expect(container.getElementsByClassName('rc-slider-handle')).toHaveLength(3);

    rerender(<Slider range value={[2, 4]} />);
    expect(container.getElementsByClassName('rc-slider-handle')).toHaveLength(2);
  });

  it('not moved if controlled', () => {
    const onChange = jest.fn();
    const { container } = render(<Slider range value={[2, 4, 6]} onChange={onChange} />);
    doMouseMove(container, 0, 9999999);

    expect(onChange).toHaveBeenCalled();

    expect(container.querySelector('.rc-slider-handle-dragging')).toHaveStyle({
      left: '2%',
    });
  });

  // Not trigger onChange anymore
  // it('should only update bounds that are out of range', () => {
  //   const props = { min: 0, max: 10000, value: [0.01, 10000], onChange: jest.fn() };
  //   const range = mount(<Slider range {...props} step={0.1} />);
  //   range.setProps({ min: 0, max: 500 });

  //   expect(props.onChange).toHaveBeenCalledWith([0.01, 500]);
  // });

  // Not trigger onChange anymore
  // it('should only update bounds if they are out of range', () => {
  //   const props = { min: 0, max: 10000, value: [0.01, 10000], onChange: jest.fn() };
  //   const range = mount(<Slider range {...props} />);
  //   range.setProps({ min: 0, max: 500, value: [0.01, 466] });

  //   expect(props.onChange).toHaveBeenCalledTimes(0);
  // });

  // https://github.com/react-component/slider/pull/256
  // Move to antd instead
  // it('should handle multi handle mouseEnter correctly', () => {
  //   const wrapper = mount(<Slider range WithTooltip min={0} max={1000} defaultValue={[50, 55]} />);
  //   wrapper.find('.rc-slider-handle').at(1).simulate('mouseEnter');
  //   expect(wrapper.state().visibles[0]).toBe(true);
  //   wrapper.find('.rc-slider-handle').at(3).simulate('mouseEnter');
  //   expect(wrapper.state().visibles[1]).toBe(true);
  //   wrapper.find('.rc-slider-handle').at(1).simulate('mouseLeave');
  //   expect(wrapper.state().visibles[0]).toBe(false);
  //   wrapper.find('.rc-slider-handle').at(3).simulate('mouseLeave');
  //   expect(wrapper.state().visibles[1]).toBe(false);
  // });

  it('should keep pushable when not allowCross', () => {
    const onChange = jest.fn();
    const { container } = render(
      <Slider range allowCross={false} onChange={onChange} defaultValue={[29, 40]} pushable={10} />,
    );

    fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[0], {
      keyCode: keyCode.UP,
    });
    expect(onChange).toHaveBeenCalledWith([30, 40]);

    onChange.mockReset();
    fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[0], {
      keyCode: keyCode.UP,
    });
    expect(onChange).not.toHaveBeenCalled();

    onChange.mockReset();
    fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[1], {
      keyCode: keyCode.UP,
    });
    expect(onChange).toHaveBeenCalledWith([30, 41]);

    // Push to the edge
    for (let i = 0; i < 99; i += 1) {
      fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[1], {
        keyCode: keyCode.DOWN,
      });
    }
    expect(onChange).toHaveBeenCalledWith([30, 40]);

    onChange.mockReset();
    fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[1], {
      keyCode: keyCode.DOWN,
    });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('pushable & allowCross', () => {
    const onChange = jest.fn();
    const { container } = render(
      <Slider range onChange={onChange} defaultValue={[10, 30, 50]} pushable={10} />,
    );

    // Left to Right
    for (let i = 0; i < 99; i += 1) {
      fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[0], {
        keyCode: keyCode.UP,
      });
    }
    expect(onChange).toHaveBeenCalledWith([80, 90, 100]);

    // Center to Left
    for (let i = 0; i < 99; i += 1) {
      fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[1], {
        keyCode: keyCode.DOWN,
      });
    }
    expect(onChange).toHaveBeenCalledWith([0, 10, 100]);

    // Right to Right
    for (let i = 0; i < 99; i += 1) {
      fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[2], {
        keyCode: keyCode.DOWN,
      });
    }
    expect(onChange).toHaveBeenCalledWith([0, 10, 20]);

    // Center to Right
    for (let i = 0; i < 99; i += 1) {
      fireEvent.keyDown(container.getElementsByClassName('rc-slider-handle')[1], {
        keyCode: keyCode.UP,
      });
    }
    expect(onChange).toHaveBeenCalledWith([0, 90, 100]);
  });

  it('pushes decimal handles in both directions', () => {
    const onChange = jest.fn();
    const { container } = render(
      <Slider
        range
        min={0}
        max={1}
        step={0.1}
        pushable={0.1}
        defaultValue={[0.5, 0.6, 0.7]}
        onChange={onChange}
      />,
    );
    doMouseMove(container, 50, 60, 'rc-slider-handle', 0);
    fireEvent.mouseUp(document);
    expect(onChange).toHaveBeenLastCalledWith([0.6, 0.7, 0.8]);

    doMouseMove(container, 80, 70, 'rc-slider-handle', 2);
    fireEvent.mouseUp(document);
    expect(onChange).toHaveBeenLastCalledWith([0.5, 0.6, 0.7]);
  });

  describe('should render correctly when allowCross', () => {
    function testLTR(name, func) {
      it(name, () => {
        const onChange = jest.fn();
        const { container, unmount } = render(
          <Slider range onChange={onChange} defaultValue={[20, 40]} />,
        );

        // Do move
        func(container);

        expect(onChange).toHaveBeenCalledWith([40, 100]);

        unmount();
      });
    }

    testLTR('mouse', (container) => doMouseMove(container, 0, 9999));
    testLTR('touch', (container) => doTouchMove(container, 0, 9999));

    it('reverse', () => {
      const onChange = jest.fn();
      const { container } = render(
        <Slider range onChange={onChange} defaultValue={[20, 40]} reverse />,
      );

      // Do move
      doMouseMove(container, 0, -10);

      expect(onChange).toHaveBeenCalledWith([30, 40]);
    });

    it('vertical', () => {
      const onChange = jest.fn();
      const { container } = render(
        <Slider range onChange={onChange} defaultValue={[20, 40]} vertical />,
      );

      // Do move
      doMouseMove(container, 0, -10);

      expect(onChange).toHaveBeenCalledWith([30, 40]);
    });

    it('vertical & reverse', () => {
      const onChange = jest.fn();
      const { container } = render(
        <Slider range onChange={onChange} defaultValue={[20, 40]} vertical reverse />,
      );

      // Do move
      doMouseMove(container, 0, -10);

      expect(onChange).toHaveBeenCalledWith([10, 40]);
    });
  });

  describe('should keep pushable with pushable s defalutValue when not allowCross and setState', () => {
    function test(name, func) {
      it(name, () => {
        const onChange = jest.fn();

        const Demo = () => {
          const [value, setValue] = React.useState([20, 40]);

          return (
            <Slider
              range
              onChange={(values: number[]) => {
                setValue(values);
                onChange(values);
              }}
              value={value}
              allowCross={false}
              pushable
            />
          );
        };

        global.error = true;
        const { container, unmount } = render(<Demo />);

        // Do move
        func(container);

        expect(onChange).toHaveBeenCalledWith([39, 40]);

        unmount();
      });
    }

    test('mouse', (container) => doMouseMove(container, 0, 9999));
    test('touch', (container) => doTouchMove(container, 0, 9999));
  });

  describe('track draggable', () => {
    function test(name, func) {
      it(name, () => {
        const onChange = jest.fn();

        const { container, unmount } = render(
          <Slider range={{ draggableTrack: true }} defaultValue={[0, 30]} onChange={onChange} />,
        );

        // Do move
        func(container);

        expect(onChange).toHaveBeenCalledWith([20, 50]);

        unmount();
      });
    }

    test('mouse', (container) => doMouseMove(container, 0, 20, 'rc-slider-track'));
    test('touch', (container) => doTouchMove(container, 0, 20, 'rc-slider-track'));

    it('stops tracking the mouse when a native drag ends without mouseup', () => {
      const onChange = jest.fn();
      const onChangeComplete = jest.fn();
      const { container } = render(
        <div draggable>
          <Slider
            range={{ draggableTrack: true }}
            defaultValue={[0, 30]}
            onChange={onChange}
            onChangeComplete={onChangeComplete}
          />
        </div>,
      );

      doMouseDown(container, 10, 'rc-slider-track');
      fireEvent.dragStart(container.firstElementChild);
      fireEvent.dragEnd(container.firstElementChild);
      doMouseDrag(40);
      fireEvent.mouseUp(document);
      expect(onChange).not.toHaveBeenCalled();
      expect(onChangeComplete).not.toHaveBeenCalled();

      doMouseMove(container, 10, 30, 'rc-slider-track');
      fireEvent.mouseUp(document);
      expect(onChangeComplete).toHaveBeenCalledTimes(1);
      expect(onChangeComplete).toHaveBeenCalledWith([20, 50]);
    });
  });

  it('keeps decimal values aligned with step when dragging the track', () => {
    const onChange = jest.fn();
    const onChangeComplete = jest.fn();
    const { container } = render(
      <Slider
        range={{ draggableTrack: true }}
        min={0}
        max={1}
        step={0.1}
        defaultValue={[0.1, 0.2]}
        onChange={onChange}
        onChangeComplete={onChangeComplete}
      />,
    );

    doMouseMove(container, 10, 20, 'rc-slider-track');
    expect(onChange).toHaveBeenLastCalledWith([0.2, 0.3]);

    fireEvent.mouseUp(document);
    expect(onChangeComplete).toHaveBeenCalledWith([0.2, 0.3]);
  });

  it('keeps the distance between handles when dragging the track off a mark', () => {
    const onChange = jest.fn();
    const { container } = render(
      <Slider
        range={{ draggableTrack: true }}
        step={10}
        marks={{ 24: '24' }}
        defaultValue={[0, 24]}
        onChange={onChange}
      />,
    );

    doMouseMove(container, 0, 10, 'rc-slider-track');
    expect(onChange).toHaveBeenLastCalledWith([10, 34]);
  });

  it('keeps values in exponent notation when dragging the track', () => {
    const onChange = jest.fn();
    const { container } = render(
      <Slider
        range={{ draggableTrack: true }}
        min={0}
        max={4e-7}
        step={1e-7}
        marks={{ [1e-7]: '1', [2e-7]: '2', [3e-7]: '3' }}
        defaultValue={[1e-7, 2e-7]}
        onChange={onChange}
      />,
    );

    doMouseMove(container, 25, 50, 'rc-slider-track');
    expect(onChange).toHaveBeenLastCalledWith([2e-7, 3e-7]);
  });

  it('sets aria-orientation to default on the handle', () => {
    const { container } = render(<Slider range />);
    expect(container.getElementsByClassName('rc-slider-handle')[0]).toHaveAttribute(
      'aria-orientation',
      'horizontal',
    );
  });

  it('sets aria-orientation to vertical on the handles of vertical Slider', () => {
    const { container } = render(<Slider range vertical defaultValue={[0, 20]} />);
    expect(container.getElementsByClassName('rc-slider-handle')[0]).toHaveAttribute(
      'aria-orientation',
      'vertical',
    );
    expect(container.getElementsByClassName('rc-slider-handle')[1]).toHaveAttribute(
      'aria-orientation',
      'vertical',
    );
  });

  it('sets aria-label on the handles', () => {
    const { container } = render(
      <Slider range ariaLabelForHandle={['Some Label', 'Some other Label']} />,
    );
    expect(container.getElementsByClassName('rc-slider-handle')[0]).toHaveAttribute(
      'aria-label',
      'Some Label',
    );
    expect(container.getElementsByClassName('rc-slider-handle')[1]).toHaveAttribute(
      'aria-label',
      'Some other Label',
    );
  });

  it('sets aria-labelledby on the handles', () => {
    const { container } = render(
      <Slider range ariaLabelledByForHandle={['some_id', 'some_other_id']} />,
    );
    expect(container.getElementsByClassName('rc-slider-handle')[0]).toHaveAttribute(
      'aria-labelledby',
      'some_id',
    );
    expect(container.getElementsByClassName('rc-slider-handle')[1]).toHaveAttribute(
      'aria-labelledby',
      'some_other_id',
    );
  });

  it('sets aria-describedby on the handles', () => {
    const { container } = render(
      <Slider range ariaDescribedByForHandle={['some_description', 'some_other_description']} />,
    );
    expect(container.getElementsByClassName('rc-slider-handle')[0]).toHaveAttribute(
      'aria-describedby',
      'some_description',
    );
    expect(container.getElementsByClassName('rc-slider-handle')[1]).toHaveAttribute(
      'aria-describedby',
      'some_other_description',
    );
  });

  it('sets aria-valuetext on the handles', () => {
    const { container } = render(
      <Slider
        range
        min={0}
        max={5}
        defaultValue={[1, 3]}
        ariaValueTextFormatterForHandle={[
          (value) => `${value} of something`,
          (value) => `${value} of something else`,
        ]}
      />,
    );
    expect(container.getElementsByClassName('rc-slider-handle')[0]).toHaveAttribute(
      'aria-valuetext',
      '1 of something',
    );
    expect(container.getElementsByClassName('rc-slider-handle')[1]).toHaveAttribute(
      'aria-valuetext',
      '3 of something else',
    );
  });

  // Corresponds to the issue described in https://github.com/react-component/slider/issues/690.
  it('should correctly display a dynamically changed number of handles', () => {
    const props = {
      range: true,
      allowCross: false,
      marks: {
        0: { label: '0', style: {} },
        25: { label: '25', style: {} },
        50: { label: '50', style: {} },
        75: { label: '75', style: {} },
        100: { label: '100', style: {} },
      },
      step: null,
    };

    const { container, rerender } = render(<Slider {...props} value={[0, 25, 50, 75, 100]} />);

    const verifyHandles = (values) => {
      // Has the number of handles that we set.
      expect(container.getElementsByClassName('rc-slider-handle')).toHaveLength(values.length);

      // Handles have the values that we set.
      Array.from(container.getElementsByClassName('rc-slider-handle')).forEach((ele, index) => {
        expect(ele).toHaveAttribute('aria-valuenow', values[index].toString());
      });
    };

    // Assert that handles are correct initially.
    verifyHandles([0, 25, 50, 75, 100]);

    // Assert that handles are correct after decreasing their number.
    rerender(<Slider {...props} value={[0, 75, 100]} />);
    verifyHandles([0, 75, 100]);

    // Assert that handles are correct after increasing their number.
    rerender(<Slider {...props} value={[0, 25, 75, 100]} />);
    verifyHandles([0, 25, 75, 100]);
  });

  describe('focus & blur', () => {
    it('focus()', () => {
      const handleFocus = jest.fn();
      const { container } = render(<Slider range min={0} max={20} onFocus={handleFocus} />);
      container.querySelector<HTMLDivElement>('.rc-slider-handle')!.focus();
      expect(handleFocus).toHaveBeenCalled();
    });

    it('blur()', () => {
      const handleBlur = jest.fn();
      const { container } = render(<Slider range min={0} max={20} onBlur={handleBlur} />);
      container.querySelector<HTMLDivElement>('.rc-slider-handle')!.focus();
      container.querySelector<HTMLDivElement>('.rc-slider-handle')!.blur();
      expect(handleBlur).toHaveBeenCalled();
    });
  });

  it('warning for `draggableTrack` and `mergedStep=null`', () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    render(<Slider range={{ draggableTrack: true }} step={null} />);

    expect(errorSpy).toHaveBeenCalledWith(
      'Warning: `draggableTrack` is not supported when `step` is `null`.',
    );
    errorSpy.mockRestore();
  });

  it('Track should have the correct thickness', () => {
    const { container } = render(
      <Slider range={{ draggableTrack: true }} allowCross={false} reverse defaultValue={[0, 40]} />,
    );

    const { container: containerVertical } = render(
      <Slider
        range={{ draggableTrack: true }}
        allowCross={false}
        reverse
        defaultValue={[0, 40]}
        vertical
        style={{ height: '300px' }}
      />,
    );
    expect(container.querySelector('.rc-slider-track-draggable')).toBeTruthy();
    expect(containerVertical.querySelector('.rc-slider-track-draggable')).toBeTruthy();
  });

  it('styles', () => {
    const { container } = render(
      <Slider
        range
        value={[0, 10]}
        styles={{
          tracks: { backgroundColor: '#654321' },
          track: { backgroundColor: '#123456' },
          handle: { backgroundColor: '#112233' },
          rail: { backgroundColor: '#332211' },
        }}
      />,
    );

    expect(container.querySelector('.rc-slider-tracks')).toHaveStyle({
      backgroundColor: '#654321',
    });
    expect(container.querySelector('.rc-slider-track')).toHaveStyle({
      backgroundColor: '#123456',
    });
    expect(container.querySelector('.rc-slider-handle')).toHaveStyle({
      backgroundColor: '#112233',
    });
    expect(container.querySelector('.rc-slider-rail')).toHaveStyle({
      backgroundColor: '#332211',
    });
  });

  it('classNames', () => {
    const { container } = render(
      <Slider
        range
        value={[0, 10]}
        classNames={{
          tracks: 'my-tracks',
          track: 'my-track',
          handle: 'my-handle',
          rail: 'my-rail',
        }}
      />,
    );

    expect(container.querySelector('.rc-slider-tracks')).toHaveClass('my-tracks');
    expect(container.querySelector('.rc-slider-track')).toHaveClass('my-track');
    expect(container.querySelector('.rc-slider-handle')).toHaveClass('my-handle');
    expect(container.querySelector('.rc-slider-rail')).toHaveClass('my-rail');
  });

  describe('editable', () => {
    it('click to create', () => {
      const onChange = jest.fn();
      const { container } = render(
        <Slider
          onChange={onChange}
          min={0}
          max={100}
          value={[0, 100]}
          range={{ editable: true }}
        />,
      );

      doMouseDown(container, 50, 'rc-slider', true);

      expect(onChange).toHaveBeenCalledWith([0, 50, 100]);
    });

    it('can not editable with draggableTrack at same time', () => {
      const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      render(<Slider range={{ editable: true, draggableTrack: true }} />);

      expect(errorSpy).toHaveBeenCalledWith(
        'Warning: `editable` can not work with `draggableTrack`.',
      );
      errorSpy.mockRestore();
    });

    describe('drag out to remove', () => {
      it('hides the active handle when a native drag interrupts removal', () => {
        const onChangeComplete = jest.fn();
        const { container } = render(
          <div draggable>
            <Slider
              range={{ editable: true }}
              defaultValue={[20, 60]}
              activeHandleRender={(ori) => ori}
              onChangeComplete={onChangeComplete}
            />
          </div>,
        );

        doMouseDown(container, 60, 'rc-slider-handle', false, 1);
        fireEvent.mouseMove(document, { clientX: 60, clientY: 220 });
        expect(container.querySelectorAll('.rc-slider-handle')).toHaveLength(3);

        fireEvent.dragStart(container.firstElementChild);
        fireEvent.dragEnd(container.firstElementChild);
        expect(container.querySelectorAll('.rc-slider-handle')).toHaveLength(1);
        expect(onChangeComplete).not.toHaveBeenCalled();
      });

      it('uncontrolled', () => {
        const onChange = jest.fn();
        const onChangeComplete = jest.fn();
        const { container } = render(
          <Slider
            onChange={onChange}
            onChangeComplete={onChangeComplete}
            min={0}
            max={100}
            defaultValue={[0, 50, 100]}
            range={{ editable: true }}
          />,
        );

        doMouseMove(container, 0, 1000);
        expect(onChange).toHaveBeenCalledWith([50, 100]);

        expect(container.querySelectorAll('.rc-slider-track')).toHaveLength(1);

        // Fire mouse up
        fireEvent.mouseUp(container.querySelector('.rc-slider-handle')!);
        expect(onChangeComplete).toHaveBeenCalledWith([50, 100]);
      });

      it('out and back', () => {
        const onChange = jest.fn();
        const onChangeComplete = jest.fn();
        const { container } = render(
          <Slider
            onChange={onChange}
            onChangeComplete={onChangeComplete}
            min={0}
            max={100}
            defaultValue={[0, 50]}
            range={{ editable: true }}
          />,
        );

        doMouseMove(container, 0, 1000);
        expect(onChange).toHaveBeenCalledWith([50]);

        doMouseDrag(0);
        expect(onChange).toHaveBeenCalledWith([0, 50]);

        // Fire mouse up
        fireEvent.mouseUp(container.querySelector('.rc-slider-handle')!);
        expect(onChangeComplete).toHaveBeenCalledWith([0, 50]);
      });

      it('controlled', () => {
        const onChange = jest.fn();
        const onChangeComplete = jest.fn();

        const Demo = () => {
          const [value, setValue] = React.useState([0, 50, 100]);
          return (
            <Slider
              onChange={(nextValue: number[]) => {
                onChange(nextValue);
                setValue(nextValue);
              }}
              onChangeComplete={onChangeComplete}
              min={0}
              max={100}
              value={value}
              range={{ editable: true }}
            />
          );
        };

        const { container } = render(<Demo />);

        doMouseMove(container, 0, 1000);
        expect(onChange).toHaveBeenCalledWith([50, 100]);

        // Fire mouse up
        fireEvent.mouseUp(container.querySelector('.rc-slider-handle')!);
        expect(onChangeComplete).toHaveBeenCalledWith([50, 100]);
      });
    });

    it('key to delete', () => {
      const onChange = jest.fn();
      const onChangeComplete = jest.fn();

      const { container } = render(
        <Slider
          onChange={onChange}
          onChangeComplete={onChangeComplete}
          min={0}
          max={100}
          defaultValue={[0, 50, 100]}
          range={{ editable: true }}
          // Test for active handle render
          activeHandleRender={(ori) => ori}
        />,
      );

      const handle = container.querySelectorAll('.rc-slider-handle')[1];

      fireEvent.mouseEnter(handle);
      fireEvent.keyDown(handle, {
        keyCode: keyCode.DELETE,
      });

      expect(onChange).toHaveBeenCalledWith([0, 100]);
      expect(onChangeComplete).toHaveBeenNthCalledWith(1, [0, 100]);

      // Clear all
      fireEvent.keyDown(container.querySelector('.rc-slider-handle')!, {
        keyCode: keyCode.BACKSPACE,
      });
      fireEvent.keyDown(container.querySelector('.rc-slider-handle')!, {
        keyCode: keyCode.DELETE,
      });
      expect(onChange).toHaveBeenCalledWith([]);
      expect(onChangeComplete).toHaveBeenNthCalledWith(2, [100]);
      expect(onChangeComplete).toHaveBeenNthCalledWith(3, []);
      expect(onChangeComplete).toHaveBeenCalledTimes(3);

      // 2 handle
      expect(container.querySelectorAll('.rc-slider-handle')).toHaveLength(0);
    });

    it('not remove when minCount', () => {
      const onChange = jest.fn();
      const onChangeComplete = jest.fn();

      const { container } = render(
        <Slider
          onChange={onChange}
          onChangeComplete={onChangeComplete}
          min={0}
          max={100}
          defaultValue={[0]}
          range={{ editable: true, minCount: 1 }}
          activeHandleRender={(ori) => ori}
        />,
      );

      const handle = container.querySelector('.rc-slider-handle');

      // Key
      fireEvent.mouseEnter(handle!);
      fireEvent.keyDown(handle!, {
        keyCode: keyCode.DELETE,
      });
      expect(onChange).not.toHaveBeenCalled();
      expect(onChangeComplete).not.toHaveBeenCalled();

      // Mouse
      doMouseMove(container, 0, 1000);
      expect(onChange).toHaveBeenCalledWith([100]);
    });

    it('maxCount not add', () => {
      const onChange = jest.fn();
      const { container } = render(
        <Slider
          onChange={onChange}
          min={0}
          max={100}
          value={[0, 100]}
          range={{ editable: true, maxCount: 2 }}
        />,
      );

      doMouseDown(container, 50, 'rc-slider', true);
      expect(onChange).toHaveBeenCalledWith([0, 50]);
    });
  });

  it('keeps pushable when clicking the track', () => {
    const onChange = jest.fn();
    const { container } = render(
      <Slider range defaultValue={[20, 40]} pushable={20} onChange={onChange} />,
    );

    doMouseDown(container, 30, 'rc-slider', true);
    fireEvent.mouseUp(document);

    expect(onChange).toHaveBeenLastCalledWith([10, 30]);
  });

  it('keeps pushable when inserting an editable handle', () => {
    const onChange = jest.fn();
    const { container } = render(
      <Slider
        range={{ editable: true }}
        defaultValue={[20, 40]}
        pushable={20}
        onChange={onChange}
      />,
    );

    doMouseDown(container, 30, 'rc-slider', true);
    fireEvent.mouseUp(document);

    expect(onChange).toHaveBeenLastCalledWith([10, 30, 50]);
  });

  describe('disabled as array', () => {
    const getHandle = (container: HTMLElement, index = 0) =>
      container.getElementsByClassName('rc-slider-handle')[index] as HTMLElement;

    const repeatKeyDown = (element: Element, code: number, count: number) => {
      for (let i = 0; i < count; i += 1) {
        fireEvent.keyDown(element, { keyCode: code });
      }
    };

    const getLastChange = (onChange: jest.Mock) =>
      onChange.mock.calls[onChange.mock.calls.length - 1][0];

    it('respects handle disabled state and boolean disabled fallback', () => {
      const onChange = jest.fn();
      const { container, rerender } = render(
        <Slider
          range
          defaultValue={[0, 50, 100]}
          disabled={[true, false, true]}
          onChange={onChange}
        />,
      );

      const disabledHandle = getHandle(container, 0);
      const enabledHandle = getHandle(container, 1);

      expect(disabledHandle).not.toHaveAttribute('tabIndex');
      expect(disabledHandle).toHaveAttribute('aria-disabled', 'true');
      expect(enabledHandle).toHaveAttribute('tabIndex');
      expect(enabledHandle).toHaveAttribute('aria-disabled', 'false');

      fireEvent.keyDown(disabledHandle, { keyCode: keyCode.RIGHT });
      doMouseMove(container, 0, 80, 'rc-slider-handle');
      fireEvent.mouseUp(document);
      expect(onChange).not.toHaveBeenCalled();

      fireEvent.keyDown(enabledHandle, { keyCode: keyCode.RIGHT });
      expect(onChange).toHaveBeenCalledWith([0, 51, 100]);

      rerender(<Slider range defaultValue={[20, 50]} disabled={true} onChange={onChange} />);
      expect(getHandle(container, 0)).not.toHaveAttribute('tabIndex');
      doMouseDown(container, 30, 'rc-slider', true);
      fireEvent.mouseUp(document);
      expect(onChange).toHaveBeenCalledTimes(1);
    });

    it('moves only eligible handles when clicking the track', () => {
      const onChange = jest.fn();
      const { container, rerender } = render(
        <Slider range value={[0, 50, 100]} disabled={[true, false, true]} onChange={onChange} />,
      );

      doMouseDown(container, 10, 'rc-slider', true);
      fireEvent.mouseUp(document);
      expect(onChange).toHaveBeenCalledWith([0, 10, 100]);

      onChange.mockClear();
      rerender(
        <Slider range value={[20, 50, 80]} disabled={[true, false, false]} onChange={onChange} />,
      );
      doMouseDown(container, 10, 'rc-slider', true);
      fireEvent.mouseUp(document);
      expect(onChange).not.toHaveBeenCalled();

      rerender(
        <Slider range value={[20, 50, 80]} disabled={[false, false, true]} onChange={onChange} />,
      );
      doMouseDown(container, 90, 'rc-slider', true);
      fireEvent.mouseUp(document);
      expect(onChange).not.toHaveBeenCalled();

      rerender(
        <Slider range value={[0, 50, 100]} disabled={[true, true, true]} onChange={onChange} />,
      );
      doMouseDown(container, 10, 'rc-slider', true);
      fireEvent.mouseUp(document);
      expect(onChange).not.toHaveBeenCalled();
    });

    it('disables editable operations when any handle is disabled', () => {
      const onChange = jest.fn();
      const { container, rerender } = render(
        <Slider
          range={{ editable: true }}
          value={[0, 50, 100]}
          disabled={[false, true, false]}
          onChange={onChange}
        />,
      );

      const handle = getHandle(container, 0);
      fireEvent.mouseEnter(handle);
      fireEvent.keyDown(handle, { keyCode: keyCode.DELETE });
      expect(onChange).not.toHaveBeenCalled();

      doMouseDown(container, 25, 'rc-slider', true);
      fireEvent.mouseUp(document);
      expect(onChange).toHaveBeenCalledWith([25, 50, 100]);

      onChange.mockClear();
      rerender(
        <Slider
          range={{ editable: true }}
          value={[20, 60]}
          disabled={[true, false]}
          onChange={onChange}
        />,
      );

      doMouseDown(container, 40, 'rc-slider', true);
      fireEvent.mouseUp(document);
      expect(onChange).toHaveBeenCalledWith([20, 40]);
    });

    it('disables draggableTrack only when rendered handles are disabled', () => {
      const onChange = jest.fn();
      const { container, unmount } = render(
        <Slider
          range={{ draggableTrack: true }}
          defaultValue={[0, 50]}
          disabled={[false, true]}
          onChange={onChange}
        />,
      );

      const track = container.getElementsByClassName('rc-slider-track')[0];
      const mouseDown = createEvent.mouseDown(track);
      Object.defineProperties(mouseDown, {
        clientX: { get: () => 0 },
        clientY: { get: () => 0 },
      });
      fireEvent(track, mouseDown);

      const mouseMove = createEvent.mouseMove(document, { clientX: 20, clientY: 20 });
      fireEvent(document, mouseMove);
      fireEvent.mouseUp(document);

      expect(onChange).not.toHaveBeenCalled();

      unmount();

      const onMove = jest.fn();
      const { container: enabledContainer } = render(
        <Slider
          range={{ draggableTrack: true }}
          defaultValue={[20, 60]}
          disabled={[false, false, true]}
          onChange={onMove}
        />,
      );

      doMouseMove(enabledContainer, 20, 30, 'rc-slider-track');
      fireEvent.mouseUp(document);
      expect(onMove).toHaveBeenCalledWith([30, 70]);
    });

    it('blocks clicks on the aggregate track only when track dragging is disabled by a handle', () => {
      const onChange = jest.fn();
      const props = {
        defaultValue: [0, 50],
        disabled: [false, true],
        styles: { tracks: { height: 8 } },
        onChange,
      };
      const { container, rerender } = render(
        <Slider {...props} range={{ draggableTrack: true }} />,
      );

      doMouseDown(container, 20, 'rc-slider-tracks', true);
      fireEvent.mouseUp(document);
      expect(onChange).not.toHaveBeenCalled();

      rerender(<Slider {...props} range />);
      doMouseDown(container, 20, 'rc-slider-tracks', true);
      fireEvent.mouseUp(document);
      expect(onChange).toHaveBeenCalledWith([20, 50]);
    });

    it('keeps ordinary track clicks working with a disabled handle', () => {
      const onChange = jest.fn();
      const { container } = render(
        <Slider range defaultValue={[0, 50]} disabled={[false, true]} onChange={onChange} />,
      );

      doMouseDown(container, 20, 'rc-slider-track', true);
      fireEvent.mouseUp(document);
      expect(onChange).toHaveBeenCalledWith([20, 50]);
    });

    it('keeps keyboard movement inside disabled handle boundaries', () => {
      const onChange = jest.fn();
      const { container, unmount } = render(
        <Slider
          range
          defaultValue={[20, 50, 80]}
          disabled={[false, true, false]}
          onChange={onChange}
        />,
      );

      repeatKeyDown(getHandle(container, 0), keyCode.RIGHT, 50);
      expect(getLastChange(onChange)[0]).toBeLessThanOrEqual(50);

      unmount();
      onChange.mockClear();

      const { container: boundaryContainer } = render(
        <Slider
          range
          defaultValue={[20, 50, 80]}
          disabled={[true, false, true]}
          onChange={onChange}
        />,
      );
      const middleHandle = getHandle(boundaryContainer, 1);

      middleHandle.focus();
      fireEvent.keyDown(middleHandle, { keyCode: keyCode.HOME });
      expect(onChange).toHaveBeenCalledWith([20, 20, 80]);
      expect(getHandle(boundaryContainer, 1)).toHaveFocus();

      onChange.mockClear();
      fireEvent.keyDown(getHandle(boundaryContainer, 1), { keyCode: keyCode.END });
      expect(onChange).toHaveBeenCalledWith([20, 80, 80]);
    });

    it('respects pushable boundaries around disabled handles', () => {
      const onChange = jest.fn();
      const { container } = render(
        <Slider
          range
          defaultValue={[20, 40, 60, 80]}
          disabled={[false, true, false, false]}
          pushable={10}
          onChange={onChange}
        />,
      );

      repeatKeyDown(getHandle(container, 0), keyCode.UP, 30);
      expect(getLastChange(onChange)[0]).toBe(30);
      expect(getLastChange(onChange)[1]).toBe(40);

      onChange.mockClear();

      repeatKeyDown(getHandle(container, 3), keyCode.LEFT, 50);
      expect(getLastChange(onChange)[2]).toBe(50);
      expect(getLastChange(onChange)[2] - getLastChange(onChange)[1]).toBe(10);
    });

    it('respects disabled boundaries with allowCross=false and step=null', () => {
      const onChange = jest.fn();
      const { container, unmount } = render(
        <Slider
          range
          defaultValue={[20, 50, 80]}
          disabled={[false, true, false]}
          allowCross={false}
          onChange={onChange}
        />,
      );

      repeatKeyDown(getHandle(container, 0), keyCode.RIGHT, 50);
      expect(getLastChange(onChange)[0]).toBeLessThanOrEqual(50);

      unmount();
      onChange.mockClear();

      const { container: stepContainer } = render(
        <Slider
          range
          defaultValue={[20, 50, 80]}
          disabled={[false, true, false]}
          step={null}
          marks={{ 0: '0', 50: '50', 100: '100' }}
          pushable={10}
          onChange={onChange}
        />,
      );

      fireEvent.keyDown(getHandle(stepContainer, 0), { keyCode: keyCode.RIGHT });
      expect(getLastChange(onChange)[0]).toBeLessThanOrEqual(50);
    });
  });
});
