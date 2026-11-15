// Tiny flag so the header can ask before leaving a page that has unsaved edits.
let dirty = false;
export const setUnsaved = (v: boolean) => { dirty = v; };
export const hasUnsaved = () => dirty;
