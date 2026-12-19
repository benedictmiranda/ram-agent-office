// Where things stand in the lot, from Sir Robert's 3D plan (land plano.stl, metres).
// In the plan x is east and y is north. In the lot x is east and z is south, with the office house in the middle of its own corner.
// So the lot's x is the plan's x minus 5.68, and the lot's z is 10.2 minus the plan's y. Every number from the plan goes through these two.
export const X = (x) => +(x - 5.68).toFixed(3);
export const Z = (y) => +(10.2 - y).toFixed(3);

// The walls (the plan's inner faces, x 0.25 to 49.75 and y 0.8 to 18.8) and the five-metre gate in the south wall (plan x 9 to 14).
// The one place we leave the plan: the west wall is 2.6 m further out, because our office is bigger than the plan's house
// and the plan's wall would leave no room for the covered walk beside it.
export const LOT = { w: X(0.25) - 2.6, e: X(49.75), n: Z(18.8), s: Z(0.8), gate: [X(9), X(14)] };
