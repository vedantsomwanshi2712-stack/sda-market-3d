/** How much the picture is simplified on slower machines. `far` counts every distance longer when choosing detail: 2 means things look as they would from twice as far. */
export const ease = { far: 1 };
/** For each level of core/pace.ts: dots drawn for each dot of the window at most, the distance factor, and whether people and vehicles cast sun shadows (they always keep the soft one at their feet). */
export const LEVELS: { dots: number; far: number; cast: boolean }[] = [
  { dots: 1.5, far: 1, cast: true }, { dots: 1.2, far: 1.2, cast: true }, { dots: 1, far: 1.6, cast: true }, { dots: 1, far: 2.2, cast: false }, { dots: 0.8, far: 2.8, cast: false }, { dots: 0.65, far: 3.5, cast: false },
];
