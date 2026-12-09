<<<<<<< HEAD
// Espace restaurateur sous /restaurateur (role RESTAURATEUR uniquement).
import { RestaurateurPage } from '../../features/restaurateur/RestaurateurPage.jsx';
import { RoleGate } from '../providers.jsx';
=======
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../shared/components/Button.jsx';
import { Icon } from '../../shared/components/Icon.jsx';
import { setAccessToken } from '../../shared/api/client.js';
import { ORDER_STATUS_LABELS } from '../../shared/constants/orderStatus.js';
import { RoleGate } from '../providers.jsx';

const initialOrders = [
  {
    id: '2026-000875',
    createdAt: '13:04',
    fulfillment: 'Livraison',
    payment: 'Payée en ligne',
    status: 'PAID',
    customer: 'Emmanuel M.',
    note: 'Un seul piment à part, merci.',
    items: ['2 × Poulet DG · grande portion', '1 × Ndolé aux crevettes · plantain'],
    total: 14500,
    isNew: true,
  },
  {
    id: '2026-000872',
    createdAt: '12:51',
    fulfillment: 'Livraison',
    payment: 'Espèces à la livraison',
    status: 'PREPARING',
    customer: 'Nadine T.',
    note: 'Merci de bien emballer la sauce.',
    items: ['1 × Poulet DG · portion normale', '1 × Koki & plantain'],
    total: 8500,
    isNew: false,
  },
  {
    id: '2026-000870',
    createdAt: '12:36',
    fulfillment: 'Retrait',
    payment: 'Payée en ligne',
    status: 'READY',
    customer: 'Pauline N.',
    note: 'Appeler à l’arrivée.',
    items: ['2 × Poulet braisé · demi-poulet'],
    total: 11000,
    isNew: false,
  },
];

const initialDishes = [
  { id: 'dish-1', name: 'Poulet DG', category: 'Plats du jour', price: 4500, available: true },
  { id: 'dish-2', name: 'Ndolé aux crevettes', category: 'Plats du jour', price: 5000, available: true },
  { id: 'dish-3', name: 'Koki & plantain', category: 'Plats du jour', price: 3500, available: false },
  { id: 'dish-4', name: 'Jus de gingembre', category: 'Boissons', price: 1000, available: true },
];

const initialRestaurant = {
  name: 'La Force du Poulet',
  manager: 'Emmanuel M.',
  phone: '+237 6 77 41 20 58',
  address: 'Akwa, rue Joss, Douala',
  zone: 'Akwa, Bonanjo, Deido',
  preparation: '20',
  openingHours: 'Tous les jours, 10 h – 22 h',
};

const sections = [
  { id: 'orders', label: 'Commandes', icon: 'receipt' },
  { id: 'menu', label: 'Menu', icon: 'bowl' },
  { id: 'restaurant', label: 'Restaurant', icon: 'store' },
  { id: 'statistics', label: 'Statistiques', icon: 'chart' },
  { id: 'payments', label: 'Paiements', icon: 'wallet' },
];

function formatXaf(amount) {
  return `${new Intl.NumberFormat('fr-FR').format(amount)} FCFA`;
}

function StatusBadge({ children, kind = 'positive' }) {
  return (
    <span className={`restaurant-status restaurant-status--${kind}`}>
      <Icon name={kind === 'danger' ? 'close' : 'check'} size={15} />
      {children}
    </span>
  );
}

function Feedback({ children, kind = 'success' }) {
  return (
    <p className={`restaurant-feedback restaurant-feedback--${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      {children}
    </p>
  );
}

function OrderCard({ order, onAdvance, onRefuse }) {
  const nextAction = order.status === 'ACCEPTED'
    ? 'Démarrer la préparation'
    : order.status === 'PREPARING'
      ? 'Marquer prête'
      : null;

  return (
    <article className={`restaurant-order${order.isNew ? ' restaurant-order--new' : ''}`}>
      {order.isNew && <p aria-live="assertive" className="restaurant-order__alert"><Icon name="bolt" size={16} /> Nouvelle commande payée</p>}
      <div className="restaurant-order__heading">
        <div>
          <h3>Commande n° {order.id}</h3>
          <span>Reçue à {order.createdAt} · {order.customer}</span>
        </div>
        <StatusBadge>{ORDER_STATUS_LABELS[order.status]}</StatusBadge>
      </div>
      <div className="restaurant-order__tags">
        <span>{order.fulfillment}</span>
        <StatusBadge kind={order.payment === 'Payée en ligne' ? 'positive' : 'neutral'}>{order.payment}</StatusBadge>
      </div>
      <ul className="restaurant-order__items">
        {order.items.map((item) => <li key={item}>{item}</li>)}
      </ul>
      <p className="restaurant-order__note"><strong>Note :</strong> {order.note}</p>
      <div className="restaurant-order__total"><span>Total</span><strong>{formatXaf(order.total)}</strong></div>
      {order.status === 'PAID' && (
        <div className="restaurant-order__actions">
          <Button onClick={() => onRefuse(order)} variant="outline">Refuser</Button>
          <Button onClick={() => onAdvance(order.id, 'ACCEPTED')} variant="secondary">Accepter</Button>
        </div>
      )}
      {nextAction && (
        <Button className="restaurant-order__advance" onClick={() => onAdvance(order.id, order.status === 'ACCEPTED' ? 'PREPARING' : 'READY')}>
          {nextAction} <Icon name="arrowRight" size={17} />
        </Button>
      )}
      {order.status === 'ACCEPTED' && <p className="restaurant-order__hint">À lancer en cuisine pour poursuivre le traitement.</p>}
    </article>
  );
}

function ScopeNotice({ children }) {
  return (
    <div className="restaurant-scope-notice" role="status">
      <span className="restaurant-scope-notice__icon"><Icon name="clock" size={20} /></span>
      <div><strong>Module non inclus dans le périmètre actuel</strong><p>{children}</p></div>
    </div>
  );
}

function ActionDialog({ title, description, reason, setReason, onCancel, onConfirm, confirmLabel, requiresReason }) {
  return (
    <div className="restaurant-dialog-backdrop">
      <section aria-labelledby="restaurant-dialog-title" aria-modal="true" className="restaurant-dialog" role="dialog">
        <h2 id="restaurant-dialog-title">{title}</h2>
        <p>{description}</p>
        {requiresReason && (
          <label className="restaurant-field">
            <span>Motif du refus <strong aria-hidden="true">*</strong></span>
            <textarea autoFocus maxLength={500} onChange={(event) => setReason(event.target.value)} required rows={3} value={reason} />
          </label>
        )}
        <div className="restaurant-dialog__actions">
          <Button onClick={onCancel} variant="outline">Annuler</Button>
          <Button disabled={requiresReason && !reason.trim()} onClick={onConfirm} variant={requiresReason ? 'danger' : 'primary'}>{confirmLabel}</Button>
        </div>
      </section>
    </div>
  );
}
>>>>>>> origin/main

export const restaurateurRoutes = [
  {
    path: '/restaurateur',
<<<<<<< HEAD
    element: (
      <RoleGate role="RESTAURATEUR">
        <RestaurateurPage />
      </RoleGate>
    ),
=======
    element: <RoleGate role="RESTAURATEUR"><RestaurateurPage /></RoleGate>,
>>>>>>> origin/main
  },
];

function RestaurateurPage() {
  const navigate = useNavigate();
  const [section, setSection] = useState('orders');
  const [mobileOrderFilter, setMobileOrderFilter] = useState('PAID');
  const [orders, setOrders] = useState(initialOrders);
  const [dishes, setDishes] = useState(initialDishes);
  const [restaurant, setRestaurant] = useState(initialRestaurant);
  const [isOpen, setIsOpen] = useState(true);
  const [feedback, setFeedback] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [reason, setReason] = useState('');
  const [dishForm, setDishForm] = useState(null);
  const [photoError, setPhotoError] = useState('');
  const [photoName, setPhotoName] = useState('');

  useEffect(() => {
    // Remplacer ce délai de démonstration par EventSource lorsque le flux SSE sera exposé.
    const timer = window.setTimeout(() => {
      setOrders((current) => {
        if (current.some((order) => order.id === '2026-000877')) return current;
        return [{
          id: '2026-000877',
          createdAt: 'À l’instant',
          fulfillment: 'Livraison',
          payment: 'Payée en ligne',
          status: 'PAID',
          customer: 'Nadine T.',
          note: 'Sans piment, s’il vous plaît.',
          items: ['1 × Poulet DG · portion normale'],
          total: 6500,
          isNew: true,
        }, ...current];
      });
      setFeedback({ kind: 'success', text: 'Nouvelle commande payée reçue.' });
    }, 5000);

    return () => window.clearTimeout(timer);
  }, []);

  function showFeedback(text, kind = 'success') {
    setFeedback({ text, kind });
  }

  function advanceOrder(orderId, status) {
    setOrders((current) => current.map((order) => order.id === orderId
      ? { ...order, status, isNew: false }
      : order));
    showFeedback(`Commande n° ${orderId} : ${ORDER_STATUS_LABELS[status].toLowerCase()}.`);
  }

  function confirmRefusal() {
    if (!dialog?.order || !reason.trim()) return;
    setOrders((current) => current.map((order) => order.id === dialog.order.id
      ? { ...order, status: 'REFUSED', isNew: false }
      : order));
    showFeedback(`Commande n° ${dialog.order.id} refusée. Le client sera informé et le remboursement traité par le système.`, 'error');
    setDialog(null);
    setReason('');
  }

  function startDishForm(dish = null) {
    setDishForm(dish
      ? { ...dish }
      : { id: `dish-${Date.now()}`, name: '', category: 'Plats du jour', price: '', available: true });
    setPhotoError('');
    setPhotoName('');
  }

  function handlePhotoChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setPhotoName('');
      setPhotoError('Choisissez une image JPEG ou PNG.');
      event.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setPhotoName('');
      setPhotoError('La photo doit peser 2 Mo maximum.');
      event.target.value = '';
      return;
    }
    setPhotoError('');
    setPhotoName(file.name);
  }

  function saveDish(event) {
    event.preventDefault();
    if (!dishForm || !dishForm.name.trim() || Number(dishForm.price) < 0) return;
    setDishes((current) => {
      const exists = current.some((dish) => dish.id === dishForm.id);
      return exists
        ? current.map((dish) => dish.id === dishForm.id ? { ...dishForm, name: dishForm.name.trim(), price: Number(dishForm.price) } : dish)
        : [...current, { ...dishForm, name: dishForm.name.trim(), price: Number(dishForm.price) }];
    });
    showFeedback(`Le plat « ${dishForm.name.trim()} » a été enregistré.`);
    setDishForm(null);
  }

  function confirmDeleteDish() {
    if (!dialog?.dish) return;
    setDishes((current) => current.filter((dish) => dish.id !== dialog.dish.id));
    showFeedback(`Le plat « ${dialog.dish.name} » a été supprimé.`);
    setDialog(null);
  }

  function saveRestaurant(event) {
    event.preventDefault();
    showFeedback('Les informations du restaurant ont été enregistrées.');
  }

  function logout() {
    setAccessToken(null);
    navigate('/connexion', { replace: true });
  }

  const orderColumns = [
    { id: 'PAID', title: 'À accepter', items: orders.filter((order) => order.status === 'PAID') },
    { id: 'PREPARING', title: 'En préparation', items: orders.filter((order) => ['ACCEPTED', 'PREPARING'].includes(order.status)) },
    { id: 'READY', title: 'Prêtes', items: orders.filter((order) => order.status === 'READY') },
  ];

  return (
    <main className="restaurant-app">
      <aside className="restaurant-sidebar">
        <a aria-label="LaTchopLaLa, accueil" className="restaurant-brand" href="/"><img alt="LaTchop Là Là" src="/latchoplala-logo.jpeg" /></a>
        <div className="restaurant-sidebar__identity">
          <span className="restaurant-avatar">{restaurant.name.slice(0, 1)}</span>
          <span><strong>{restaurant.name}</strong><small>{restaurant.address}</small></span>
        </div>
        <nav aria-label="Navigation restaurateur" className="restaurant-nav">
          {sections.map((item) => (
            <button aria-current={section === item.id ? 'page' : undefined} className={section === item.id ? 'is-active' : ''} key={item.id} onClick={() => { setSection(item.id); setFeedback(null); }} type="button">
              <Icon name={item.icon} size={19} /><span>{item.label}</span>
              {item.id === 'orders' && orders.filter((order) => order.status === 'PAID').length > 0 && <span className="restaurant-nav__count">{orders.filter((order) => order.status === 'PAID').length}</span>}
            </button>
          ))}
        </nav>
      </aside>

      <div className="restaurant-main">
        <header className="restaurant-topbar">
          <a aria-label="LaTchopLaLa, accueil" className="restaurant-brand restaurant-brand--mobile" href="/"><img alt="LaTchop Là Là" src="/latchoplala-logo.jpeg" /></a>
          <div className="restaurant-topbar__heading"><strong>{restaurant.name}</strong><span>Votre espace restaurateur</span></div>
          <button aria-pressed={isOpen} className={`restaurant-open-toggle${isOpen ? ' is-open' : ''}`} onClick={() => { setIsOpen((current) => !current); showFeedback(isOpen ? 'Le restaurant est maintenant fermé aux nouvelles commandes.' : 'Le restaurant est maintenant ouvert.'); }} type="button">
            <span aria-hidden="true" className="restaurant-open-toggle__dot" /> Restaurant {isOpen ? 'ouvert' : 'fermé'}
          </button>
          <button aria-label="Se déconnecter" className="restaurant-logout" onClick={logout} title="Se déconnecter" type="button"><Icon name="logout" size={19} /><span>Déconnexion</span></button>
        </header>

        <div className="restaurant-mobile-nav" aria-label="Navigation restaurateur mobile">
          {sections.map((item) => <button aria-current={section === item.id ? 'page' : undefined} className={section === item.id ? 'is-active' : ''} key={item.id} onClick={() => { setSection(item.id); setFeedback(null); }} type="button"><Icon name={item.icon} size={18} /><span>{item.label}</span></button>)}
        </div>

        <div className="restaurant-content">
          {feedback && <Feedback kind={feedback.kind}>{feedback.text}</Feedback>}

          {section === 'orders' && (
            <section aria-labelledby="restaurant-orders-title">
              <div className="restaurant-page-heading">
                <div><p className="restaurant-eyebrow">Alerte visuelle active</p><h1 id="restaurant-orders-title">Commandes en direct</h1><p>Les commandes payées apparaissent ici pour traitement.</p></div>
                <StatusBadge kind={isOpen ? 'positive' : 'neutral'}>{isOpen ? 'Restaurant ouvert' : 'Restaurant fermé'}</StatusBadge>
              </div>
              <div aria-label="Filtrer les commandes par étape" className="restaurant-order-tabs">
                {orderColumns.map((column) => <button aria-pressed={mobileOrderFilter === column.id} key={column.id} onClick={() => setMobileOrderFilter(column.id)} type="button">{column.title}<span>{column.items.length}</span></button>)}
              </div>
              <div className="restaurant-order-board">
                {orderColumns.map((column) => (
                  <section aria-labelledby={`orders-${column.id}`} className={`restaurant-order-column${mobileOrderFilter === column.id ? ' is-mobile-active' : ''}`} key={column.id}>
                    <div className="restaurant-order-column__heading"><h2 id={`orders-${column.id}`}>{column.title}</h2><span>{column.items.length}</span></div>
                    {column.items.length ? column.items.map((order) => (
                      <OrderCard key={order.id} onAdvance={advanceOrder} onRefuse={(item) => { setReason(''); setDialog({ kind: 'refuse', order: item }); }} order={order} />
                    )) : <p className="restaurant-column-empty">Aucune commande</p>}
                  </section>
                ))}
              </div>
            </section>
          )}

          {section === 'menu' && (
            <section aria-labelledby="restaurant-menu-title">
              <div className="restaurant-page-heading"><div><p className="restaurant-eyebrow">Catalogue du restaurant</p><h1 id="restaurant-menu-title">Menu</h1><p>Gérez vos catégories, vos plats et leur disponibilité.</p></div><Button onClick={() => startDishForm()}>Ajouter un plat</Button></div>
              {[...new Set(dishes.map((dish) => dish.category))].map((category) => (
                <section aria-labelledby={`category-${category.replaceAll(' ', '-')}`} className="restaurant-menu-category" key={category}>
                  <h2 id={`category-${category.replaceAll(' ', '-')}`}>{category}</h2>
                  <div className="restaurant-menu-list">
                    {dishes.filter((dish) => dish.category === category).map((dish) => (
                      <article className="restaurant-dish" key={dish.id}>
                        <div className="restaurant-dish__info"><span aria-hidden="true" className="restaurant-dish__icon"><Icon name="bowl" size={20} /></span><div><h3>{dish.name}</h3><strong>{formatXaf(dish.price)}</strong></div></div>
                        <StatusBadge kind={dish.available ? 'positive' : 'neutral'}>{dish.available ? 'Disponible' : 'Masqué'}</StatusBadge>
                        <div className="restaurant-dish__actions">
                          <button aria-label={`${dish.available ? 'Masquer' : 'Afficher'} ${dish.name}`} className="restaurant-text-action" onClick={() => { setDishes((current) => current.map((item) => item.id === dish.id ? { ...item, available: !item.available } : item)); showFeedback(dish.available ? `${dish.name} est masqué du catalogue.` : `${dish.name} est de nouveau visible.`); }} type="button">{dish.available ? 'Masquer' : 'Afficher'}</button>
                          <button aria-label={`Modifier ${dish.name}`} className="restaurant-text-action" onClick={() => startDishForm(dish)} type="button">Modifier</button>
                          <button aria-label={`Supprimer ${dish.name}`} className="restaurant-text-action restaurant-text-action--danger" onClick={() => setDialog({ kind: 'deleteDish', dish })} type="button">Supprimer</button>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              ))}
              {!dishes.length && <div className="restaurant-empty"><h2>Votre menu est vide</h2><p>Ajoutez votre premier plat pour commencer.</p></div>}
            </section>
          )}

          {section === 'restaurant' && (
            <section aria-labelledby="restaurant-settings-title">
              <div className="restaurant-page-heading"><div><p className="restaurant-eyebrow">Informations visibles par les clients</p><h1 id="restaurant-settings-title">Restaurant</h1></div></div>
              <form className="restaurant-panel restaurant-settings-form" onSubmit={saveRestaurant}>
                <div className="restaurant-form-grid">
                  <label className="restaurant-field"><span>Nom du restaurant</span><input onChange={(event) => setRestaurant((current) => ({ ...current, name: event.target.value }))} required value={restaurant.name} /></label>
                  <label className="restaurant-field"><span>Téléphone</span><input onChange={(event) => setRestaurant((current) => ({ ...current, phone: event.target.value }))} type="tel" value={restaurant.phone} /></label>
                  <label className="restaurant-field restaurant-field--full"><span>Adresse</span><input onChange={(event) => setRestaurant((current) => ({ ...current, address: event.target.value }))} value={restaurant.address} /></label>
                  <label className="restaurant-field"><span>Zone de livraison</span><input onChange={(event) => setRestaurant((current) => ({ ...current, zone: event.target.value }))} value={restaurant.zone} /></label>
                  <label className="restaurant-field"><span>Temps moyen de préparation (minutes)</span><input min="1" onChange={(event) => setRestaurant((current) => ({ ...current, preparation: event.target.value }))} type="number" value={restaurant.preparation} /></label>
                  <label className="restaurant-field restaurant-field--full"><span>Horaires</span><input onChange={(event) => setRestaurant((current) => ({ ...current, openingHours: event.target.value }))} value={restaurant.openingHours} /></label>
                </div>
                <Button type="submit">Enregistrer les modifications</Button>
              </form>
            </section>
          )}

          {section === 'statistics' && <section aria-labelledby="restaurant-statistics-title"><div className="restaurant-page-heading"><div><p className="restaurant-eyebrow">Activité de votre établissement</p><h1 id="restaurant-statistics-title">Statistiques</h1></div></div><ScopeNotice>Le tableau de bord restaurateur F-54 est prévu après la livraison des fonctionnalités obligatoires.</ScopeNotice></section>}
          {section === 'payments' && <section aria-labelledby="restaurant-payments-title"><div className="restaurant-page-heading"><div><p className="restaurant-eyebrow">Suivi financier</p><h1 id="restaurant-payments-title">Paiements</h1></div></div><ScopeNotice>Le suivi des sommes dues et les exports F-34 ne font pas partie du périmètre actuel.</ScopeNotice></section>}
        </div>
      </div>

      {dishForm && (
        <div className="restaurant-dialog-backdrop">
          <form aria-labelledby="dish-form-title" aria-modal="true" className="restaurant-dialog" onSubmit={saveDish} role="dialog">
            <h2 id="dish-form-title">{dishes.some((dish) => dish.id === dishForm.id) ? 'Modifier le plat' : 'Ajouter un plat'}</h2>
            <label className="restaurant-field"><span>Nom du plat</span><input autoFocus maxLength={100} onChange={(event) => setDishForm((current) => ({ ...current, name: event.target.value }))} required value={dishForm.name} /></label>
            <label className="restaurant-field"><span>Catégorie</span><input maxLength={80} onChange={(event) => setDishForm((current) => ({ ...current, category: event.target.value }))} required value={dishForm.category} /></label>
            <label className="restaurant-field"><span>Prix en FCFA</span><input min="0" onChange={(event) => setDishForm((current) => ({ ...current, price: event.target.value }))} required type="number" value={dishForm.price} /></label>
            <label className="restaurant-field"><span>Photo JPEG ou PNG (2 Mo maximum)</span><input accept="image/jpeg,image/png" onChange={handlePhotoChange} type="file" />{photoName && <small>{photoName}</small>}{photoError && <small className="restaurant-field__error" role="alert">{photoError}</small>}</label>
            <div className="restaurant-dialog__actions"><Button onClick={() => setDishForm(null)} variant="outline">Annuler</Button><Button disabled={Boolean(photoError)} type="submit">Enregistrer le plat</Button></div>
          </form>
        </div>
      )}

      {dialog?.kind === 'refuse' && <ActionDialog confirmLabel="Confirmer le refus" description={`Le client sera informé et le remboursement sera déclenché pour la commande n° ${dialog.order.id}.`} onCancel={() => setDialog(null)} onConfirm={confirmRefusal} reason={reason} requiresReason setReason={setReason} title="Refuser cette commande ?" />}
      {dialog?.kind === 'deleteDish' && <ActionDialog confirmLabel="Supprimer le plat" description={`« ${dialog.dish.name} » sera retiré du menu. Cette action est irréversible.`} onCancel={() => setDialog(null)} onConfirm={confirmDeleteDish} reason="" requiresReason={false} setReason={() => {}} title="Supprimer ce plat ?" />}
    </main>
  );
}
