// Espace restaurateur sous /restaurateur : menus, commandes entrantes.
import { PendingAuthPage } from '../../features/auth/AuthPages.jsx';

export const restaurateurRoutes = [
  {
    path: '/restaurateur',
    element: (
      <PendingAuthPage
        actionHref="/"
        actionLabel="Retour à l’accueil"
        description="Votre espace restaurateur sera disponible après la mise en place du tableau de bord."
        statusMessage="La connexion est acceptée, mais le tableau de bord restaurateur n’est pas encore disponible."
        title="Espace Restaurateur"
      />
    ),
  },
];
