import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  alignHeldStepAnimationTimes,
  alignStepAnimationClocks,
} from '../Source/Components/StepMotion.ts';

// A runtime CSS animation replacement can have a new start time although the
// native geometry is still running. HMR is not required for this failure.
function effect(startTime, delay = 0, playState = 'running') {
  let time = startTime;
  let writes = 0;
  return {
    get startTime() {
      return time;
    },
    set startTime(value) {
      time = value;
      writes++;
    },
    get writes() {
      return writes;
    },
    delay,
    playState,
  };
}

test('step clocks realign recreated CSS animations without restarting geometry or stagger delays', () => {
  const native = [effect(2300, 0), effect(2300, 2400), effect(2300, 4800), effect(2300, 7200)];
  const css = [effect(5822, 0), effect(5822, -7200), effect(2300, -4800), effect(5822, -2400)];
  const paused = effect(6800, 0, 'paused');
  assert.equal(alignStepAnimationClocks(native, [...css, paused]), 2300);
  assert.deepEqual(
    css.map((item) => item.startTime),
    [2300, 2300, 2300, 2300],
  );
  assert.deepEqual(
    css.map((item) => item.delay),
    [0, -7200, -4800, -2400],
  );
  assert.deepEqual(
    native.map((item) => item.writes),
    [0, 0, 0, 0],
  );
  assert.equal(paused.startTime, 6800);
  assert.deepEqual(
    css.map((item) => item.writes),
    [1, 1, 0, 1],
  );
  // Ordinary animationstart notifications in later steps cause no clock writes.
  assert.equal(alignStepAnimationClocks(native, css), 2300);
  assert.deepEqual(
    css.map((item) => item.writes),
    [1, 1, 0, 1],
  );
  // Mobile without geometry retains the previous CSS cycle origin.
  const mobile = [effect(5822), effect(5822, -7200)];
  assert.equal(alignStepAnimationClocks([], mobile, 2300), 2300);
  assert.deepEqual(
    mobile.map((item) => item.startTime),
    [2300, 2300],
  );
});

test('paused CSS recreation resumes from the geometry’s held current time', () => {
  const native = [
    { currentTime: 3528, delay: 0 },
    { currentTime: 3528, delay: 2400 },
  ];
  const css = [
    { currentTime: 0, delay: 0 },
    { currentTime: 0, delay: -7200 },
  ];
  alignHeldStepAnimationTimes(native, css);
  assert.deepEqual(
    css.map((item) => item.currentTime),
    [3528, 3528],
  );
  assert.deepEqual(
    css.map((item) => item.delay),
    [0, -7200],
  );
  const mobile = [{ currentTime: 0 }];
  alignHeldStepAnimationTimes([], mobile, 3528);
  assert.equal(mobile[0].currentTime, 3528);
});
