// Routes publiques et espace client : catalogue, panier, commande, suivi.
import { LandingPage } from '../../features/catalog/LandingPage.jsx';
import { CatalogPage } from '../../features/catalog/CatalogPage.jsx';
import { RestaurantMenuPage } from '../../features/catalog/RestaurantMenuPage.jsx';
import { CartPage } from '../../features/cart/CartPage.jsx';
import {
  LoginPage,
  PendingAuthPage,
  RegisterPage,
} from '../../features/auth/AuthPages.jsx';

export const clientRoutes = [
  {
    path: '/',
    element: <LandingPage />,
  },
  {
    path: '/restaurants',
    element: <CatalogPage />,
  },
  {
    path: '/restaurants/:restaurantId',
    element: <RestaurantMenuPage />,
  },
  {
    path: '/cart',
    element: <CartPage />,
  },
  {
    path: '/connexion',
    element: <LoginPage />,
  },
  {
    path: '/inscription',
    element: <RegisterPage />,
  },
  {
    path: '/inscription/restaurateur',
    element: (
      <PendingAuthPage
        description="Le dossier restaurateur et sa validation seront disponibles prochainement."
        title="Inscription Restaurateur"
      />
    ),
  },
  {
    path: '/inscription/livreur',
    element: (
      <PendingAuthPage
        description="Le dossier livreur et sa validation seront disponibles prochainement."
        title="Inscription Livreur"
      />
    ),
  },
  {
    path: '/mot-de-passe-oublie',
    element: (
      <PendingAuthPage
        actionHref="/connexion"
        actionLabel="Retour à la connexion"
        description="La réinitialisation nécessite encore son endpoint backend et son formulaire sécurisé."
        title="Mot de passe oublié"
      />
    ),
  },
  // { path: '/orders/:id', element: <OrderTrackingPage /> },
];
