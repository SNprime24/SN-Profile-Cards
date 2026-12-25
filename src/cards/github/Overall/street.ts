// The parts of the city card that are not data: the far city, the back row, and the street
// with a train.

import { circle, group, path, rect, seededRandom } from '../../../shared/index.ts';
import { PANEL_Y } from '../../utils/index.ts';
import type { Context } from './context.ts';
import { GROUND_Y } from './layout.ts';

const FAR_CITY = '#2a3265';
const FAR_STEP = 26;
const BACK_ROW = { wall: '#1e2550', edge: '#3a4682', window: '#2f3a6e', litWindow: '#c9954f' };
const BACK_ROW_SEED = 57;
const WINDOW_GAP = { x: 8, y: 9 };
const WINDOW_SIZE = 4;
// The random number of a window: below the first limit it is dark, and above the second it is lit.
const DARK_BELOW = 0.5;
const LIT_ABOVE = 0.93;

const RAIL = '#5b6bc0';
// Indian Railways: blue coaches with a cream band, and a red and white engine in front.
const COACH = { wall: '#2c4f9e', window: '#ffcf70' };
const ENGINE = { wall: '#c92a2a', window: '#ffe8a3', light: '#fff3bf' };
const BAND = '#f3e6c4';
const TRAIN_HEIGHT = 15;
const COACH_PLACES = [0, 60, 120];
const ENGINE_PLACE = 180;

// A row of darker buildings behind the weeks, on the full-width card only. They are not data,
// so they have few windows and only dim ones.
export function drawBackRow({ width, full }: Context): string {
  if (!full) return '';
  const random = seededRandom(BACK_ROW_SEED);
  let row = '';
  let x = 8;
  while (x < width - 8) {
    const buildingWidth = 16 + random() * 20;
    const height = 44 + random() * 86;
    const top = GROUND_Y - height;
    row +=
      rect(x, top, buildingWidth, height, BACK_ROW.wall) +
      rect(x, top, buildingWidth, 1.2, BACK_ROW.edge);
    for (let y = top + 6; y < GROUND_Y - 8; y += WINDOW_GAP.y) {
      for (let k = 0; k < Math.floor(buildingWidth / WINDOW_GAP.x); k++) {
        row += drawBackWindow(x + 3 + k * WINDOW_GAP.x, y, random());
      }
    }
    x += buildingWidth + 2 + random() * 8;
  }
  return row;
}

function drawBackWindow(x: number, y: number, light: number): string {
  if (light < DARK_BELOW) return '';
  const isLit = light > LIT_ABOVE;
  const color = isLit ? BACK_ROW.litWindow : BACK_ROW.window;
  return rect(x, y, WINDOW_SIZE, WINDOW_SIZE, color, isLit ? 'opacity=".55"' : '');
}

export function drawFarCity({ width, random }: Context): string {
  let far = '';
  for (let x = -6; x < width; x += FAR_STEP) {
    const height = 30 + random() * 52;
    far += rect(x, GROUND_Y - height, FAR_STEP + 0.4, height, FAR_CITY);
  }
  return far;
}

// The rail with a train.
export function drawStreet({ width, theme }: Context): string {
  const train = COACH_PLACES.map(drawCoach).join('') + drawEngine(ENGINE_PLACE);
  const place = { transform: `translate(0 ${GROUND_Y - TRAIN_HEIGHT})` };
  return (
    rect(0, GROUND_Y, width, PANEL_Y - GROUND_Y, theme.ground) +
    rect(0, GROUND_Y, width, 2, RAIL) +
    group({ class: 'train' }, group(place, train))
  );
}

function drawCoach(x: number): string {
  const windows = [5, 18, 31, 44].map((place) => rect(x + place, 3, 9, 5, COACH.window));
  return (
    rect(x, 0, 58, TRAIN_HEIGHT, COACH.wall, 'rx="2"') +
    rect(x, 9, 58, 2.5, BAND) +
    windows.join('')
  );
}

function drawEngine(x: number): string {
  return (
    path(`M${x} 0h50l8 6v9h-58z`, { fill: ENGINE.wall }) +
    rect(x, 9, 58, 2.5, BAND) +
    rect(x + 6, 3, 10, 5, ENGINE.window) +
    circle(x + 56, 11, 2, ENGINE.light)
  );
}
