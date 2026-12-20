import { create } from "zustand";

export type ToastVariant = "success" | "error" | "info" | "warning";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
  duration: number;
}

interface ToastState {
  toasts: ToastItem[];
  addToast: (toast: Omit<ToastItem, "id">) => string;
  dismissToast: (id: string) => void;
  clearAll: () => void;
}

const MAX_TOASTS = 4;
const timers = new Map<string, ReturnType<typeof setTimeout>>();

let toastCounter = 0;

function nextToastId(): string {
  toastCounter += 1;
  return `toast-${Date.now()}-${toastCounter}`;
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  addToast: (input) => {
    const id = nextToastId();
    const item: ToastItem = { ...input, id };

    set((state) => {
      const next = [...state.toasts, item];
      if (next.length > MAX_TOASTS) {
        const removed = next.shift();
        if (removed) {
          const timer = timers.get(removed.id);
          if (timer) {
            clearTimeout(timer);
            timers.delete(removed.id);
          }
        }
      }
      return { toasts: next };
    });

    if (input.duration > 0) {
      const timer = setTimeout(() => {
        timers.delete(id);
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        }));
      }, input.duration);
      timers.set(id, timer);
    }

    return id;
  },
  dismissToast: (id) => {
    const timer = timers.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.delete(id);
    }
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },
  clearAll: () => {
    for (const timer of timers.values()) {
      clearTimeout(timer);
    }
    timers.clear();
    set({ toasts: [] });
  },
}));

interface ToastOptions {
  description?: string;
  duration?: number;
}

function createToast(
  variant: ToastVariant,
  title: string,
  options?: string | ToastOptions,
) {
  const normalized: ToastOptions =
    typeof options === "string" ? { description: options } : (options ?? {});

  return useToastStore.getState().addToast({
    variant,
    title,
    description: normalized.description,
    duration: normalized.duration ?? (variant === "error" ? 5500 : 3800),
  });
}

export const toast = {
  success: (title: string, options?: string | ToastOptions) =>
    createToast("success", title, options),
  error: (title: string, options?: string | ToastOptions) =>
    createToast("error", title, options),
  info: (title: string, options?: string | ToastOptions) =>
    createToast("info", title, options),
  warning: (title: string, options?: string | ToastOptions) =>
    createToast("warning", title, options),
  dismiss: (id?: string) => {
    if (id) {
      useToastStore.getState().dismissToast(id);
    } else {
      useToastStore.getState().clearAll();
    }
  },
};
