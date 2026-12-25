// The CSS animations of the LeetCode cards, by class name.

// A falling leaf turns around its own centre.
const TURN = 'transform-box:fill-box;transform-origin:center';

export const ANIMATIONS = {
  fly:
    '@keyframes fly{0%,100%{opacity:.2;transform:translate(0,0)}' +
    '50%{opacity:1;transform:translate(7px,-9px)}}' +
    '.fly{animation:fly 5s ease-in-out infinite}',
  fall:
    '@keyframes fall{0%{opacity:0;transform:translate(0,0) rotate(0)}10%{opacity:1}' +
    '100%{opacity:0;transform:translate(-50px,130px) rotate(320deg)}}' +
    `.fall{animation:fall 8s linear infinite;${TURN}}`,
  glow: '@keyframes glow{50%{opacity:.25}}.glow{animation:glow 3s ease-in-out infinite}',
  sway:
    '@keyframes sway{from{transform:rotate(-6deg)}to{transform:rotate(6deg)}}' +
    '.sway{animation:sway 3s ease-in-out infinite alternate}',
  shake:
    '@keyframes shake{from{transform:rotate(-1.1deg)}to{transform:rotate(1.1deg)}}' +
    '.shake{animation:shake 3s ease-in-out infinite alternate}',
  // `drop` falls to the left, and `drop2` falls to the right.
  drop:
    '@keyframes drop{0%{opacity:0;transform:translate(0,0) rotate(0)}8%{opacity:1}' +
    '50%{transform:translate(-24px,80px) rotate(200deg)}90%{opacity:1}' +
    '100%{opacity:0;transform:translate(-6px,170px) rotate(400deg)}}' +
    `.drop{animation:drop 8s linear infinite;${TURN}}`,
  drop2:
    '@keyframes drop2{0%{opacity:0;transform:translate(0,0) rotate(0)}8%{opacity:1}' +
    '50%{transform:translate(22px,85px) rotate(-180deg)}90%{opacity:1}' +
    '100%{opacity:0;transform:translate(4px,170px) rotate(-380deg)}}' +
    `.drop2{animation:drop2 8s linear infinite;${TURN}}`,
};
