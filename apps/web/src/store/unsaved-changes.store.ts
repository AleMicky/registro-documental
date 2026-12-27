import { useEffect, useId } from "react";
import { create } from "zustand";

interface UnsavedChangesState {
  dirtyForms: ReadonlySet<string>;
  setDirty: (formId: string, isDirty: boolean) => void;
}

export const useUnsavedChangesStore = create<UnsavedChangesState>((set) => ({
  dirtyForms: new Set(),
  setDirty: (formId, isDirty) =>
    set((state) => {
      const dirtyForms = new Set(state.dirtyForms);
      if (isDirty) dirtyForms.add(formId);
      else dirtyForms.delete(formId);
      return { dirtyForms };
    }),
}));

/** Registra un formulario con cambios sin guardar mientras esté montado. */
export function useTrackUnsavedChanges(isDirty: boolean) {
  const formId = useId();
  const setDirty = useUnsavedChangesStore((state) => state.setDirty);

  useEffect(() => {
    setDirty(formId, isDirty);
    return () => setDirty(formId, false);
  }, [formId, isDirty, setDirty]);
}
