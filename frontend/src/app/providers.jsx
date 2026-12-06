import { CartProvider } from '../features/cart/CartContext.jsx';
import { Navigate, useLocation } from 'react-router-dom';
import { getAccessToken, getActiveRole } from '../shared/api/client.js';

const roleDestinations = {
  CLIENT: '/',
  RESTAURATEUR: '/restaurateur',
  COURIER: '/livreur',
  ADMIN: '/admin',
};

export function RoleGate({ role, children }) {
  const location = useLocation();
  const activeRole = getActiveRole();

  if (!getAccessToken() || !activeRole) {
    return <Navigate replace state={{ from: location.pathname }} to="/connexion" />;
  }

  if (activeRole !== role) {
    return <Navigate replace to={roleDestinations[activeRole] ?? '/'} />;
  }

  return children;
}

export function Providers({ children }) {
  return <CartProvider>{children}</CartProvider>;
}
