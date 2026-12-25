// The CSS animations of the Codeforces card, by class name.

import { SKY_ANIMATIONS } from '../utils/index.ts';

export const ANIMATIONS = {
  drift:
    '@keyframes drift{50%{transform:translateX(30px)}}' +
    '.drift{animation:drift 11s ease-in-out infinite}',
  flag:
    '@keyframes wave{50%{transform:scaleX(.68)}}' +
    '.flag{animation:wave 1.4s ease-in-out infinite}',
  ridge:
    '@keyframes draw{from{stroke-dashoffset:100}}' +
    '.ridge{stroke-dasharray:100;animation:draw 3s ease-out backwards}',
  climber:
    '@keyframes climb{50%{transform:translateY(-2px)}}' +
    '.climber{animation:climb 1.8s ease-in-out infinite}',
  meteor: SKY_ANIMATIONS.meteor,
  firefly:
    '@keyframes firefly{50%{opacity:.1;transform:translate(8px,-9px)}}' +
    '.firefly{animation:firefly 5s ease-in-out infinite}',
  snowflake:
    '@keyframes snow{from{transform:translate(0,-40px);opacity:0}20%,80%{opacity:.8}' +
    'to{transform:translate(-14px,60px);opacity:0}}' +
    '.snowflake{opacity:.7;animation:snow 6s linear infinite}',
  ember:
    '@keyframes ember{from{transform:translateY(40px);opacity:0}30%{opacity:1}' +
    'to{transform:translate(10px,-70px);opacity:0}}' +
    '.ember{opacity:.8;animation:ember 6s linear infinite}',
  lava: '@keyframes lava{50%{opacity:.6}}.lava{animation:lava 3s ease-in-out infinite}',
  lightning:
    '@keyframes flash{0%,86%,89%,92%,100%{opacity:.9}87%,90%{opacity:.1}}' +
    '.lightning{opacity:.9;animation:flash 6s infinite}',
  rays: '@keyframes turn{to{transform:rotate(20deg)}}.rays{animation:turn 14s linear infinite}',
  flame:
    '@keyframes flame{50%{transform:scaleY(.75)}}' +
    '.flame{animation:flame .7s ease-in-out infinite}',
};
