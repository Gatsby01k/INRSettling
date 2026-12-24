// What a visitor has said they need to move, as the strip on the first screen shows it: the
// pair of currencies the coins carry and the words cut into the lower shelf. The field that
// reads the words and the strip that shows them meet here, whichever of them is ready first.
let now = null;
const listeners = new Set();
export function tell(legend) { now = legend; for (const listener of listeners) listener(now); }
export function onTold(listener) { listeners.add(listener); listener(now); }
