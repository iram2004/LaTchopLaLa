// Le routeur assemble un fichier de routes par role : chaque interface reste isolee.
import { createBrowserRouter } from 'react-router-dom';
import { clientRoutes } from './routes/client.jsx';
import { restaurateurRoutes } from './routes/restaurateur.jsx';
import { courierRoutes } from './routes/courier.jsx';
import { adminRoutes } from './routes/admin.jsx';

export const router = createBrowserRouter([
  ...clientRoutes,
  ...restaurateurRoutes,
  ...courierRoutes,
  ...adminRoutes,
]);
