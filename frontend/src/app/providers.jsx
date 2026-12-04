import { CartProvider } from '../features/cart/CartContext.jsx';

export function Providers({ children }) {
  return <CartProvider>{children}</CartProvider>;
}
