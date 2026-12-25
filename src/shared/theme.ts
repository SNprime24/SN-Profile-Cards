// The colours that a theme gives to all cards.

export interface Theme {
  readonly name: string;
  readonly text: string;
  readonly soft: string;
  readonly muted: string;
  readonly ink: string;
  readonly panel: string;
  readonly ground: string;
  readonly divider: string;
  readonly accent: string;
}
