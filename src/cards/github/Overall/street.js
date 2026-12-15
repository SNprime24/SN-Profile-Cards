// The parts of the city card that are not data: the far city, the back row of buildings, and the street with a train.

import { rect, seededRandom } from '../../../svg.js';
import { PANEL_Y } from '../../utils/layout.js';
import { GROUND_Y } from './layout.js';

// A row of darker buildings behind the weeks, on the full-width card only. They are not data,
// so they have few windows and only dim ones.
export function drawBackRow({ width, full }) {
  if (!full) return '';
  const random = seededRandom(57);
  let row = '';
  for (let x = 8; x < width - 8;) {
    const buildingWidth = 16 + random() * 20;
    const height = 44 + random() * 86;
    const top = GROUND_Y - height;
    row += rect(x, top, buildingWidth, height, '#1e2550') + rect(x, top, buildingWidth, 1.2, '#3a4682');
    for (let y = top + 6; y < GROUND_Y - 8; y += 9) {
      for (let k = 0; k < Math.floor(buildingWidth / 8); k++) {
        const lit = random();
        if (lit < 0.5) continue;
        row += rect(x + 3 + k * 8, y, 4, 4, lit > 0.93 ? '#c9954f' : '#2f3a6e', lit > 0.93 ? 'opacity=".55"' : '');
      }
    }
    x += buildingWidth + 2 + random() * 8;
  }
  return row;
}

export function drawFarCity({ width, random }) {
  let far = '';
  for (let x = -6; x < width; x += 26) {
    const h = 30 + random() * 52;
    far += rect(x, GROUND_Y - h, 26.4, h, '#2a3265');
  }
  return far;
}

// The rail with a train.
export function drawStreet({ width, theme }) {
  // Indian Railways: blue coaches with a cream band, and a red and white engine in front.
  const coach = (x) => rect(x, 0, 58, 15, '#2c4f9e', 'rx="2"') + rect(x, 9, 58, 2.5, '#f3e6c4') + [5, 18, 31, 44].map((k) => rect(x + k, 3, 9, 5, '#ffcf70')).join('');
  const engine = (x) => `<path d="M${x} 0h50l8 6v9h-58z" fill="#c92a2a"/>` + rect(x, 9, 58, 2.5, '#f3e6c4') + rect(x + 6, 3, 10, 5, '#ffe8a3') + `<circle cx="${x + 56}" cy="11" r="2" fill="#fff3bf"/>`;
  const car = (x, i) => (i === 3 ? engine(x) : coach(x));
  return rect(0, GROUND_Y, width, PANEL_Y - GROUND_Y, theme.ground) + rect(0, GROUND_Y, width, 2, '#5b6bc0') +
    `<g class="train"><g transform="translate(0 ${GROUND_Y - 15})">${[0, 60, 120, 180].map(car).join('')}</g></g>`;
}
