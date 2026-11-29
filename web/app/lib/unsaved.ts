let dirty = false;
export const setUnsaved = (v: boolean) => { dirty = v; };
export const hasUnsaved = () => dirty;
