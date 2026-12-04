import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const CART_STORAGE_KEY = 'latchoplala-cart';
const CartContext = createContext(null);

function createEmptyCart() {
  return {
    restaurantId: null,
    restaurantName: '',
    restaurantNote: '',
    items: [],
  };
}

function isValidCart(value) {
  return (
    value &&
    (value.restaurantId === null || typeof value.restaurantId === 'string') &&
    typeof value.restaurantName === 'string' &&
    typeof (value.restaurantNote ?? '') === 'string' &&
    Array.isArray(value.items) &&
    value.items.every(
      (item) =>
        item &&
        typeof item.dishId === 'string' &&
        typeof item.dishName === 'string' &&
        Number.isSafeInteger(item.unitPriceXaf) &&
        item.unitPriceXaf >= 0 &&
        Number.isSafeInteger(item.quantity) &&
        item.quantity > 0 &&
        typeof item.notes === 'string',
    ) &&
    (value.restaurantId !== null || value.items.length === 0)
  );
}

function readInitialCart() {
  let serializedCart;

  try {
    serializedCart = window.localStorage.getItem(CART_STORAGE_KEY);
  } catch (error) {
    if (error instanceof DOMException) {
      return {
        cart: createEmptyCart(),
        error: 'Le panier ne peut pas être lu dans ce navigateur.',
      };
    }
    throw error;
  }

  if (!serializedCart) {
    return { cart: createEmptyCart(), error: '' };
  }

  let savedCart;
  try {
    savedCart = JSON.parse(serializedCart);
  } catch (error) {
    if (error instanceof SyntaxError) {
      return {
        cart: createEmptyCart(),
        error: 'Le panier enregistré est illisible. Un nouvel ajout le remplacera.',
      };
    }
    throw error;
  }

  if (!isValidCart(savedCart)) {
    return {
      cart: createEmptyCart(),
      error: 'Le panier enregistré est invalide. Un nouvel ajout le remplacera.',
    };
  }

  return {
    cart: {
      ...savedCart,
      restaurantNote: savedCart.restaurantNote ?? '',
    },
    error: '',
  };
}

export function CartProvider({ children }) {
  const [initialState] = useState(readInitialCart);
  const [cart, setCart] = useState(initialState.cart);
  const [storageError, setStorageError] = useState(initialState.error);

  const persistCart = useCallback(
    (nextCart) => {
      const subtotal = nextCart.items.reduce(
        (total, item) => total + item.unitPriceXaf * item.quantity,
        0,
      );
      const totalQuantity = nextCart.items.reduce(
        (total, item) => total + item.quantity,
        0,
      );
      if (!Number.isSafeInteger(subtotal) || !Number.isSafeInteger(totalQuantity)) {
        throw new RangeError('Le total du panier dépasse la limite autorisée.');
      }
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(nextCart));
      setCart(nextCart);
      setStorageError('');
    },
    [setCart, setStorageError],
  );

  const addItem = useCallback(
    (
      { restaurantId, restaurantName, dish, quantity = 1, notes = '' },
      { replaceExisting = false } = {},
    ) => {
      if (
        !restaurantId ||
        !restaurantName ||
        !dish?.id ||
        !dish?.name ||
        !Number.isSafeInteger(dish.priceXaf) ||
        dish.priceXaf < 0 ||
        !Number.isSafeInteger(quantity) ||
        quantity < 1 ||
        typeof notes !== 'string'
      ) {
        throw new TypeError('Les informations de l’article à ajouter sont invalides.');
      }

      const hasDifferentRestaurant =
        cart.restaurantId !== null && cart.restaurantId !== restaurantId;
      if (hasDifferentRestaurant && !replaceExisting) {
        return 'replace-required';
      }

      const currentCart = hasDifferentRestaurant ? createEmptyCart() : cart;
      const normalizedNotes = notes.trim();
      const existingItemIndex = currentCart.items.findIndex(
        (item) => item.dishId === dish.id && item.notes === normalizedNotes,
      );
      const items = [...currentCart.items];
      const nextQuantity =
        existingItemIndex >= 0
          ? items[existingItemIndex].quantity + quantity
          : quantity;
      if (!Number.isSafeInteger(nextQuantity)) {
        throw new RangeError('La quantité demandée est trop élevée.');
      }

      if (existingItemIndex >= 0) {
        items[existingItemIndex] = {
          ...items[existingItemIndex],
          quantity: nextQuantity,
        };
      } else {
        items.push({
          dishId: dish.id,
          dishName: dish.name,
          unitPriceXaf: dish.priceXaf,
          quantity,
          notes: normalizedNotes,
        });
      }

      persistCart({
        restaurantId,
        restaurantName,
        restaurantNote: currentCart.restaurantNote,
        items,
      });
      return 'added';
    },
    [cart, persistCart],
  );

  const updateQuantity = useCallback(
    (dishId, notes, quantity) => {
      if (!Number.isSafeInteger(quantity) || quantity < 1) {
        throw new TypeError('La quantité doit être un entier supérieur à zéro.');
      }

      const itemIndex = cart.items.findIndex(
        (item) => item.dishId === dishId && item.notes === notes,
      );
      if (itemIndex < 0) {
        return false;
      }

      const items = [...cart.items];
      items[itemIndex] = { ...items[itemIndex], quantity };
      persistCart({ ...cart, items });
      return true;
    },
    [cart, persistCart],
  );

  const removeItem = useCallback(
    (dishId, notes) => {
      const items = cart.items.filter(
        (item) => item.dishId !== dishId || item.notes !== notes,
      );
      if (items.length === cart.items.length) {
        return false;
      }

      persistCart(items.length > 0 ? { ...cart, items } : createEmptyCart());
      return true;
    },
    [cart, persistCart],
  );

  const updateRestaurantNote = useCallback(
    (restaurantNote) => {
      if (typeof restaurantNote !== 'string' || restaurantNote.length > 500) {
        throw new TypeError('La note du restaurant dépasse la longueur autorisée.');
      }
      if (cart.restaurantId === null) {
        return false;
      }

      persistCart({ ...cart, restaurantNote });
      return true;
    },
    [cart, persistCart],
  );

  const clearCart = useCallback(() => persistCart(createEmptyCart()), [persistCart]);

  const itemCount = useMemo(
    () => cart.items.reduce((total, item) => total + item.quantity, 0),
    [cart.items],
  );
  const subtotalXaf = useMemo(
    () =>
      cart.items.reduce(
        (total, item) => total + item.unitPriceXaf * item.quantity,
        0,
      ),
    [cart.items],
  );
  const value = useMemo(
    () => ({
      cart,
      itemCount,
      subtotalXaf,
      storageError,
      addItem,
      updateQuantity,
      removeItem,
      updateRestaurantNote,
      clearCart,
    }),
    [
      addItem,
      cart,
      clearCart,
      itemCount,
      removeItem,
      storageError,
      subtotalXaf,
      updateQuantity,
      updateRestaurantNote,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart doit être utilisé dans un CartProvider.');
  }
  return context;
}
