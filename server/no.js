/** Thrown when the owner presses something that can't be done. The message is shown to them as it is. */
export class No extends Error {}
export const no = (say) => { throw new No(say); };
