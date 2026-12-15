// Stars in the night sky. One star in 3 twinkles.

import { px } from '../../svg.js';

// `spacing` is the width for each star: a smaller value gives more stars.
export function drawStars({ width, random }, { spacing = 9, height = 190 } = {}) {
  let stars = '';
  for (let i = 0; i < width / spacing; i++) {
    const [x, y, r] = [random() * width, random() * height, 0.5 + random()];
    const look = i % 3 === 0
      ? `style="animation:twinkle ${px(2 + random() * 4)}s ${px(random() * 4)}s infinite"`
      : `opacity="${px(0.3 + random() * 0.7)}"`;
    stars += `<circle cx="${px(x)}" cy="${px(y)}" r="${px(r)}" fill="#eef1ff" ${look}/>`;
  }
  return stars;
}
