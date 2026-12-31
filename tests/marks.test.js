/* eslint-disable max-len, no-undef */
import '@testing-library/jest-dom';
import { act, fireEvent, render } from '@testing-library/react';
import { spyElementPrototypes } from '@rc-component/util';
import React from 'react';
import { createPortal } from 'react-dom';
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
    expect(container.getElementsByClassName('rc-slider-mark-text')).toHaveLength(3);
    expect(container.getElementsByClassName('rc-slider-mark-text')[0].innerHTML).toBe('0');
    expect(container.getElementsByClassName('rc-slider-mark-text')[1].innerHTML).toBe('30');
    expect(container.getElementsByClassName('rc-slider-mark-text')[2].innerHTML).toBe('100');

    const { container: container2 } = render(<Slider range value={[0, 30]} marks={marks} />);
    expect(container2.getElementsByClassName('rc-slider-mark-text')).toHaveLength(3);
    expect(container2.getElementsByClassName('rc-slider-mark-text')[0].innerHTML).toBe('0');
    expect(container2.getElementsByClassName('rc-slider-mark-text')[1].innerHTML).toBe('30');
    expect(container2.getElementsByClassName('rc-slider-mark-text')[2].innerHTML).toBe('100');

    expect(container.querySelector('.rc-slider-with-marks')).toBeTruthy();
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

  it('should select focused marks with Enter and Space only', () => {
    const onChange = jest.fn();
    const onChangeComplete = jest.fn();
    const { getByRole } = render(
      <Slider
        marks={{ 30: 'Middle', 100: 'End' }}
        onChange={onChange}
        onChangeComplete={onChangeComplete}
      />,
    );
    const middle = getByRole('button', { name: 'Middle' });
    const end = getByRole('button', { name: 'End' });
    const handle = getByRole('slider');

    expect(middle).toHaveAttribute('tabindex', '0');
    middle.focus();
    expect(fireEvent.keyDown(middle, { key: 'ArrowRight' })).toBe(true);
    expect(handle).toHaveAttribute('aria-valuenow', '0');
    expect(fireEvent.keyDown(middle, { key: 'Enter' })).toBe(false);
    expect(handle).toHaveAttribute('aria-valuenow', '30');
    expect(middle).toHaveFocus();

    end.focus();
    expect(fireEvent.keyDown(end, { key: ' ' })).toBe(false);
    expect(handle).toHaveAttribute('aria-valuenow', '100');
    expect(end).toHaveFocus();
    expect(onChange.mock.calls).toEqual([[30], [100]]);
    expect(onChangeComplete.mock.calls).toEqual([[30], [100]]);
  });

  it('should exclude disabled marks from the tab order and ignore activation', () => {
    const onChange = jest.fn();
    const onChangeComplete = jest.fn();
    const { getByRole } = render(
      <Slider
        disabled
        marks={{ 30: 'Middle' }}
        onChange={onChange}
        onChangeComplete={onChangeComplete}
      />,
    );
    const mark = getByRole('button', { name: 'Middle' });

    expect(mark).toHaveAttribute('aria-disabled', 'true');
    expect(mark).toHaveAttribute('tabindex', '-1');
    expect(fireEvent.keyDown(mark, { key: 'Enter' })).toBe(true);
    expect(fireEvent.keyDown(mark, { key: ' ' })).toBe(true);
    fireEvent.click(mark);
    expect(onChange).not.toHaveBeenCalled();
    expect(onChangeComplete).not.toHaveBeenCalled();
  });

  it('should still allow clicks on styled labels when keyboard is false', () => {
    const onChange = jest.fn();
    const { getByRole, getByText } = render(
      <Slider keyboard={false} marks={{ 30: <strong>Middle</strong> }} onChange={onChange} />,
    );
    const mark = getByRole('button', { name: 'Middle' });

    expect(mark).toHaveAttribute('tabindex', '-1');
    expect(mark).not.toHaveAttribute('aria-disabled');
    expect(fireEvent.keyDown(mark, { key: 'Enter' })).toBe(true);
    expect(fireEvent.keyDown(mark, { key: ' ' })).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(getByText('Middle'));
    expect(onChange).toHaveBeenCalledWith(30);
  });

  it('should leave keyboard and click activation to controls inside a mark', () => {
    const onChange = jest.fn();
    const onClick = jest.fn();
    const label = (
      <button type="button" onClick={onClick}>
        <strong>Details</strong>
      </button>
    );
    const { getByRole, getByText } = render(<Slider marks={{ 30: label }} onChange={onChange} />);
    const text = getByText('Details');
    const button = getByRole('button', { name: 'Details' });

    expect(button.parentElement).not.toHaveAttribute('tabindex');
    button.focus();
    expect(fireEvent.keyDown(button, { key: 'Enter' })).toBe(true);
    expect(fireEvent.keyDown(button, { key: ' ' })).toBe(true);
    fireEvent.click(text);
    expect(button).toHaveFocus();
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('should select mixed mark text but leave clicks on the help icon to its button', () => {
    const onChange = jest.fn();
    const onChangeComplete = jest.fn();
    const onHelp = jest.fn();
    const label = (
      <>
        <strong>Middle</strong>
        <button type="button" onClick={onHelp}>
          <svg aria-hidden="true" data-testid="help-icon" />
          Help
        </button>
      </>
    );
    const { getByRole, getByText, getByTestId } = render(
      <div tabIndex={0}>
        <Slider marks={{ 30: label }} onChange={onChange} onChangeComplete={onChangeComplete} />
      </div>,
    );
    const button = getByRole('button', { name: 'Help' });
    const icon = getByTestId('help-icon');
    const handle = getByRole('slider');
    expect(button.parentElement).not.toHaveAttribute('role');
    expect(button.parentElement).not.toHaveAttribute('tabindex');

    button.focus();
    fireEvent.mouseDown(icon, { clientX: 70 });
    fireEvent.mouseUp(icon);
    fireEvent.click(icon);
    expect(button).toHaveFocus();
    expect(onHelp).toHaveBeenCalledTimes(1);
    expect(handle).toHaveAttribute('aria-valuenow', '0');
    expect(onChange).not.toHaveBeenCalled();
    expect(onChangeComplete).not.toHaveBeenCalled();

    fireEvent.click(getByText('Middle'));
    expect(handle).toHaveAttribute('aria-valuenow', '30');
    expect(onChange.mock.calls).toEqual([[30]]);
    expect(onChangeComplete.mock.calls).toEqual([[30]]);
    expect(onHelp).toHaveBeenCalledTimes(1);
  });

  it('should ignore clicks in a portal outside the mark but still select its text', () => {
    const onChange = jest.fn();
    const onChangeComplete = jest.fn();
    const onPopup = jest.fn();
    const label = (
      <span>
        <span>Middle</span>
        <button type="button">Help</button>
        {createPortal(<span onClick={onPopup}>More details</span>, document.body)}
      </span>
    );
    const { getByRole, getByText } = render(
      <Slider marks={{ 30: label }} onChange={onChange} onChangeComplete={onChangeComplete} />,
    );
    const handle = getByRole('slider');

    fireEvent.click(getByText('More details'));
    expect(onPopup).toHaveBeenCalledTimes(1);
    expect(onChange).not.toHaveBeenCalled();
    expect(onChangeComplete).not.toHaveBeenCalled();
    expect(handle).toHaveAttribute('aria-valuenow', '0');

    fireEvent.click(getByText('Middle'));
    expect(onChange.mock.calls).toEqual([[30]]);
    expect(onChangeComplete.mock.calls).toEqual([[30]]);
    expect(handle).toHaveAttribute('aria-valuenow', '30');
  });

  it('should keep a mark active when its text has a negative tab index', () => {
    const onChange = jest.fn();
    const { getByRole, getByText } = render(
      <Slider value={0} marks={{ 30: <span tabIndex={-1}>Middle</span> }} onChange={onChange} />,
    );
    const mark = getByRole('button', { name: 'Middle' });

    expect(mark).toHaveAttribute('tabindex', '0');
    mark.focus();
    expect(fireEvent.keyDown(mark, { key: 'Enter' })).toBe(false);
    expect(mark).toHaveFocus();
    fireEvent.click(getByText('Middle'));
    expect(onChange.mock.calls).toEqual([[30], [30]]);
  });

  it('should leave clicks on a checkbox and its label text to the checkbox', () => {
    const onChange = jest.fn();
    const label = (
      <label>
        <input type="checkbox" tabIndex={-1} />
        <strong>Details</strong>
      </label>
    );
    const { getByRole, getByText, queryByRole } = render(
      <Slider marks={{ 30: label }} onChange={onChange} />,
    );
    const checkbox = getByRole('checkbox', { name: 'Details' });

    expect(queryByRole('button')).toBeNull();
    fireEvent.click(getByText('Details'));
    expect(checkbox).toBeChecked();
    fireEvent.click(checkbox);
    expect(checkbox).not.toBeChecked();
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each(['htmlFor', 'wrapped'])(
    'should toggle a checkbox once without selecting the mark via its %s label',
    (association) => {
      const onToggle = jest.fn();
      const onChange = jest.fn();
      const onChangeComplete = jest.fn();
      const checkbox = <input id="details" type="checkbox" onChange={onToggle} />;
      const label = (
        <label htmlFor={association === 'htmlFor' ? 'details' : undefined}>
          {association === 'wrapped' && checkbox}
          <strong>Details</strong>
        </label>
      );
      const { getByRole, getByText } = render(
        <>
          <Slider marks={{ 30: label }} onChange={onChange} onChangeComplete={onChangeComplete} />
          {association === 'htmlFor' && checkbox}
        </>,
      );

      fireEvent.click(getByText('Details'));
      expect(getByRole('checkbox', { name: 'Details' })).toBeChecked();
      expect(onToggle).toHaveBeenCalledTimes(1);
      expect(getByRole('slider')).toHaveAttribute('aria-valuenow', '0');
      expect(onChange).not.toHaveBeenCalled();
      expect(onChangeComplete).not.toHaveBeenCalled();
    },
  );

  it('should follow a label switching between text and a button in its own state', async () => {
    let showButton;
    function Label() {
      const [interactive, setInteractive] = React.useState(false);
      showButton = () => setInteractive(true);
      return interactive ? (
        <button type="button" onClick={() => setInteractive(false)}>
          Details
        </button>
      ) : (
        'Middle'
      );
    }

    const onChange = jest.fn();
    const { getByRole } = render(<Slider marks={{ 30: <Label /> }} onChange={onChange} />);
    const mark = getByRole('button', { name: 'Middle' });
    expect(mark).toHaveAttribute('tabindex', '0');

    await act(async () => showButton());
    expect(mark).not.toHaveAttribute('role');
    expect(mark).not.toHaveAttribute('tabindex');
    expect(fireEvent.keyDown(mark, { key: 'Enter' })).toBe(true);
    const button = getByRole('button', { name: 'Details' });
    button.focus();
    expect(button).toHaveFocus();
    await act(async () => {
      fireEvent.click(button);
    });
    expect(onChange).not.toHaveBeenCalled();

    expect(mark).toHaveAttribute('role', 'button');
    expect(mark).toHaveAttribute('tabindex', '0');
    mark.focus();
    expect(fireEvent.keyDown(mark, { key: ' ' })).toBe(false);
    expect(mark).toHaveFocus();
    expect(onChange).toHaveBeenCalledWith(30);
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
