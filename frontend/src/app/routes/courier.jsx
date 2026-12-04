// Espace livreur sous /livreur : courses disponibles, statut de livraison.
import { PendingAuthPage } from '../../features/auth/AuthPages.jsx';

export const courierRoutes = [
  {
    path: '/livreur',
    element: (
      <PendingAuthPage
        actionHref="/"
        actionLabel="Retour à l’accueil"
        description="Votre espace livreur sera disponible après la mise en place du tableau de bord."
        statusMessage="La connexion est acceptée, mais le tableau de bord livreur n’est pas encore disponible."
        title="Espace Livreur"
      />
    ),
  },
];
