"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { FALLBACK_IMAGE_DATA_URI } from "@/lib/storageHelpers";

const CartStateContext = createContext(null);
const CartActionsContext = createContext(null);
const STORAGE_KEY = "lucky_hardwares_cart_v1";
const EMPTY_ARRAY = [];

let cachedRaw = null;
let cachedParsed = EMPTY_ARRAY;

const toastListeners = new Set();
let currentToast = null;
let toastTimer = null;

function showCartToast(message) {
  currentToast = message;
  toastListeners.forEach((listener) => listener(currentToast));
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    currentToast = null;
    toastListeners.forEach((listener) => listener(null));
    toastTimer = null;
  }, 2600);
}

function getCartSnapshot() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_ARRAY;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw);
    cachedParsed = Array.isArray(parsed) ? parsed : EMPTY_ARRAY;
    return cachedParsed;
  } catch {
    return EMPTY_ARRAY;
  }
}

function getServerSnapshot() {
  return EMPTY_ARRAY;
}

function subscribeCart(callback) {
  const onStorage = (e) => {
    if (!e.key || e.key === STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener("lucky-cart-updated", onStorage);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("lucky-cart-updated", onStorage);
  };
}

function writeCart(nextItems) {
  try {
    const raw = JSON.stringify(nextItems);
    cachedRaw = raw;
    cachedParsed = nextItems;
    window.localStorage.setItem(STORAGE_KEY, raw);
    window.dispatchEvent(new Event("lucky-cart-updated"));
  } catch {
    // Ignore storage write errors
  }
}

const emptySubscribe = () => () => {};

function CartToast() {
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const listener = (msg) => setToast(msg);
    toastListeners.add(listener);
    return () => {
      toastListeners.delete(listener);
    };
  }, []);

  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-xl bg-navy text-white px-4 py-3 shadow-xl border border-orange/40 animate-[fadeIn_0.2s_ease-out]"
    >
      <span className="h-2.5 w-2.5 rounded-full bg-orange shrink-0" />
      <span className="text-sm font-medium">{toast}</span>
    </div>
  );
}

export function CartProvider({ children }) {
  const items = useSyncExternalStore(
    subscribeCart,
    getCartSnapshot,
    getServerSnapshot
  );
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const addToCart = useCallback((product, quantity = 1) => {
    const qty = Math.max(1, Number(quantity) || 1);
    const current = getCartSnapshot();
    const existing = current.find((item) => item.id === product.id);
    const next = existing
      ? current.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + qty }
            : item
        )
      : [
          ...current,
          {
            id: product.id,
            slug: product.slug,
            name: product.name,
            price: Number(product.price) || 0,
            image: product.images?.[0] || FALLBACK_IMAGE_DATA_URI,
            category_name: product.category_name || "",
            quantity: qty,
          },
        ];
    writeCart(next);
    showCartToast(`Added "${product.name}" to cart`);
  }, []);

  const updateQuantity = useCallback((productId, nextQty) => {
    const current = getCartSnapshot();
    const next =
      nextQty <= 0
        ? current.filter((item) => item.id !== productId)
        : current.map((item) =>
            item.id === productId ? { ...item, quantity: nextQty } : item
          );
    writeCart(next);
  }, []);

  const removeFromCart = useCallback((productId) => {
    const current = getCartSnapshot();
    writeCart(current.filter((item) => item.id !== productId));
  }, []);

  const clearCart = useCallback(() => {
    writeCart([]);
  }, []);

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const totalAmount = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const actionsValue = useMemo(
    () => ({
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
    }),
    [addToCart, updateQuantity, removeFromCart, clearCart]
  );

  const stateValue = useMemo(
    () => ({
      items,
      hydrated,
      totalItems,
      totalAmount,
    }),
    [items, hydrated, totalItems, totalAmount]
  );

  return (
    <CartActionsContext.Provider value={actionsValue}>
      <CartStateContext.Provider value={stateValue}>
        {children}
        <CartToast />
      </CartStateContext.Provider>
    </CartActionsContext.Provider>
  );
}

export function useCartActions() {
  const ctx = useContext(CartActionsContext);
  if (!ctx) {
    throw new Error("useCartActions must be used within a CartProvider");
  }
  return ctx;
}

export function useCart() {
  const state = useContext(CartStateContext);
  const actions = useContext(CartActionsContext);
  if (!state || !actions) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return useMemo(() => ({ ...state, ...actions }), [state, actions]);
}
