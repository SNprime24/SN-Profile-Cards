// The CSS animations, by class name. The drawing with no animation is also complete.
const ANIMATIONS = {
  drift: '@keyframes drift{50%{transform:translateX(30px)}}.drift{animation:drift 11s ease-in-out infinite}',
  flag: '@keyframes wave{50%{transform:scaleX(.68)}}.flag{animation:wave 1.4s ease-in-out infinite}',
  ridge: '@keyframes draw{from{stroke-dashoffset:100}}.ridge{stroke-dasharray:100;animation:draw 3s ease-out backwards}',
  climber: '@keyframes climb{50%{transform:translateY(-2px)}}.climber{animation:climb 1.8s ease-in-out infinite}',
  meteor: '@keyframes meteor{0%{transform:none;opacity:0}1%{opacity:1}7%,100%{transform:translate(120px,40px);opacity:0}}.meteor{opacity:0;animation:meteor 9s linear infinite}',
  firefly: '@keyframes firefly{50%{opacity:.1;transform:translate(8px,-9px)}}.firefly{animation:firefly 5s ease-in-out infinite}',
  snowflake: '@keyframes snow{from{transform:translate(0,-40px);opacity:0}20%,80%{opacity:.8}to{transform:translate(-14px,60px);opacity:0}}.snowflake{opacity:.7;animation:snow 6s linear infinite}',
  ember: '@keyframes ember{from{transform:translateY(40px);opacity:0}30%{opacity:1}to{transform:translate(10px,-70px);opacity:0}}.ember{opacity:.8;animation:ember 6s linear infinite}',
  lava: '@keyframes lava{50%{opacity:.6}}.lava{animation:lava 3s ease-in-out infinite}',
  lightning: '@keyframes flash{0%,86%,89%,92%,100%{opacity:.9}87%,90%{opacity:.1}}.lightning{opacity:.9;animation:flash 6s infinite}',
  rays: '@keyframes turn{to{transform:rotate(20deg)}}.rays{animation:turn 14s linear infinite}',
  flame: '@keyframes flame{50%{transform:scaleY(.75)}}.flame{animation:flame .7s ease-in-out infinite}',
};

// Returns the CSS for the classes that `body` uses.
export function stylesFor(body) {
  const used = Object.entries(ANIMATIONS).filter(([name]) => body.includes(`class="${name}"`)).map(([, css]) => css);
  return `@keyframes twinkle{50%{opacity:.15}}${used.join('')}@media(prefers-reduced-motion:reduce){*{animation:none!important}}`;
}
