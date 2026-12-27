
'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion, useAnimation } from 'framer-motion';
import type { CartItem } from '@/types';
import { useToast } from './ToastProvider';

interface FlyPayload {
  id: string;
  imageUrl: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  width: number;
  height: number;
}

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  addItem: (
    item: Omit<CartItem, 'id'>,
    sourceRect?: DOMRect | null
  ) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  subtotal: number;
  itemCount: number;
  cartIconRef: React.RefObject<HTMLButtonElement>;
  cartBadgePulse: number;
  showPlusOne: boolean;
  cartIconControls: ReturnType<typeof useAnimation>;
  couponCode: string | null;
  couponDiscount: number;
  applyCoupon: (code: string | null, discount: number) => void;
}

const STORAGE_KEY = "sheikhs_market_cart_v1";

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [flyers, setFlyers] = useState<FlyPayload[]>([]);
  const [cartBadgePulse, setCartBadgePulse] = useState(0);
  const [showPlusOne, setShowPlusOne] = useState(false);
  const [couponCode, setCouponCode] = useState<string | null>(null);
  const [couponDiscount, setCouponDiscount] = useState(0);

  const cartIconRef = useRef<HTMLButtonElement>(null);
  const cartIconControls = useAnimation();
  const { showToast } = useToast();

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);

      if (raw) {
        const parsed = JSON.parse(raw);

        if (Array.isArray(parsed)) {
          setItems(parsed);
        }
      }
    } catch {
      // Ignore corrupted storage
    }

    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items, hydrated]);

  const triggerCartBounce = useCallback(async () => {
    setCartBadgePulse((n) => n + 1);
    setShowPlusOne(true);

    setTimeout(() => {
      setShowPlusOne(false);
    }, 900);

    await cartIconControls.start({
      scale: [1, 1.3, 1],
      transition: {
        type: 'spring',
        stiffness: 400,
        damping: 14,
      },
    });
  }, [cartIconControls]);

  const addItem = useCallback(
    (newItem: Omit<CartItem, 'id'>, sourceRect?: DOMRect | null) => {
      const id = `${newItem.product_id}__${newItem.variant_id || 'default'}`;

      setItems((prev) => {
        const existing = prev.find((i) => i.id === id);

        if (existing) {
          const nextQty = Math.min(
            existing.quantity + newItem.quantity,
            existing.max_stock || 99
          );

          return prev.map((i) =>
            i.id === id ? { ...i, quantity: nextQty } : i
          );
        }

        return [...prev, { ...newItem, id }];
      });

      const targetRect = cartIconRef.current?.getBoundingClientRect();

      if (sourceRect && targetRect && typeof window !== 'undefined') {
        const flyId = `${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 6)}`;

        setFlyers((prev) => [
          ...prev,
          {
            id: flyId,
            imageUrl: newItem.image_url,
            startX: sourceRect.left,
            startY: sourceRect.top,
            endX: targetRect.left + targetRect.width / 2 - 20,
            endY: targetRect.top + targetRect.height / 2 - 20,
            width: Math.min(sourceRect.width, 140),
            height: Math.min(sourceRect.height, 160),
          },
        ]);

        setTimeout(() => {
          setFlyers((prev) =>
            prev.filter((f) => f.id !== flyId)
          );

          triggerCartBounce();
        }, 620);
      } else {
        triggerCartBounce();
      }

      showToast('Added to bag', 'success', newItem.title);
    },
    [showToast, triggerCartBounce]
  );

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const updateQuantity = useCallback((id: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.id !== id));
      return;
    }

    setItems((prev) =>
      prev.map((i) =>
        i.id === id
          ? {
              ...i,
              quantity: Math.min(quantity, i.max_stock || 99),
            }
          : i
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setCouponCode(null);
    setCouponDiscount(0);
  }, []);

  const applyCoupon = useCallback(
    (code: string | null, discount: number) => {
      setCouponCode(code);
      setCouponDiscount(discount);
    },
    []
  );

  const subtotal = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      ),
    [items]
  );

  const itemCount = useMemo(
    () =>
      items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        setIsOpen,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        subtotal,
        itemCount,
        cartIconRef,
        cartBadgePulse,
        showPlusOne,
        cartIconControls,
        couponCode,
        couponDiscount,
        applyCoupon,
      }}
    >
      {children}

      {/* Flying Add-to-Cart Ghost Images */}
      <div className="pointer-events-none fixed inset-0 z-[130]">
        <AnimatePresence>
          {flyers.map((fly) => (
            <motion.img
              key={fly.id}
              src={fly.imageUrl}
              alt=""
              initial={{
                position: 'fixed',
                left: fly.startX,
                top: fly.startY,
                width: fly.width,
                height: fly.height,
                scale: 1,
                rotate: 0,
                opacity: 0.95,
                borderRadius: '8px',
                objectFit: 'cover',
              }}
              animate={{
                left: [
                  fly.startX,
                  (fly.startX + fly.endX) / 2,
                  fly.endX,
                ],
                top: [
                  fly.startY,
                  Math.min(fly.startY, fly.endY) - 90,
                  fly.endY,
                ],
                scale: [1, 0.55, 0.2],
                rotate: [0, 6, 10],
                opacity: [0.95, 0.9, 0],
              }}
              transition={{
                duration: 0.65,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="shadow-modal"
            />
          ))}
        </AnimatePresence>
      </div>
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);

  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }

  return ctx;
}
