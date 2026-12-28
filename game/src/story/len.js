// The length of a step in x, y, z. Math.hypot does the same but makes new numbers at every call, which somebody has to collect again in the middle of a jump.
export const hyp = (x, y, z = 0) => Math.sqrt(x*x+y*y+z*z);
