/** Whether a key press belongs to something else: a text box, a menu, or a browser shortcut. */
export const isTyping = (e: KeyboardEvent) => e.ctrlKey || e.metaKey || e.altKey || inTextBox(e) || inMenu(e);

const inMenu = (e: KeyboardEvent) => e.target instanceof Element && e.target.closest('[role="menu"]') !== null;

export const inTextBox = (e: KeyboardEvent) =>
  e.target instanceof Element && e.target.closest("input, textarea, [contenteditable=true]") !== null;

/** Whether a dialog or menu is open over the screen. */
export const isCovered = () => document.querySelector('[role="dialog"], [role="menu"]') !== null;

/** For keys that stamp lyrics, which must not fire from anywhere else. */
export const isBusy = (e: KeyboardEvent) => isTyping(e) || isCovered();
