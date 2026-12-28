// Length of two or three numbers. Math.hypot makes a small list each time it is called, and that is too much garbage for work done every frame.
export const hyp = (x, y, z = 0) => Math.sqrt(x*x+y*y+z*z);
