<<<<<<< HEAD
// Espace administrateur sous /admin (role ADMIN uniquement).
import { AdminPage } from '../../features/admin/AdminPage.jsx';
import { RoleGate } from '../providers.jsx';

export const adminRoutes = [
  {
    path: '/admin',
    element: (
      <RoleGate role="ADMIN">
        <AdminPage />
      </RoleGate>
    ),
  },
];
=======
// Espace administrateur sous /admin : validation des comptes, supervision.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../shared/components/Button.jsx';
import { Icon } from '../../shared/components/Icon.jsx';
import { setAccessToken } from '../../shared/api/client.js';
import { ORDER_STATUS_LABELS } from '../../shared/constants/orderStatus.js';
import { RoleGate } from '../providers.jsx';

  const sections = [
    { id: 'dashboard', label: 'Tableau de bord', icon: 'chart' },
    { id: 'orders', label: 'Commandes', icon: 'receipt' },
    { id: 'partners', label: 'Partenaires', icon: 'store' },
    { id: 'payments', label: 'Paiements', icon: 'wallet' },
    { id: 'claims', label: 'Réclamations', icon: 'message' },
    { id: 'promotions', label: 'Promos et frais', icon: 'tag' },
  ];

  const initialPartners = [
    {
      id: 'partner-1',
      type: 'restaurant',
      name: 'Chez Maman Ngono',
      neighborhood: 'Makepe, Douala',
      contact: 'Marie-Claire Ngono',
      phone: '+237 6 77 41 20 58',
      submitted: 'Reçu il y a 2 jours',
      status: 'pending',
      documents: [
        { name: 'Registre du commerce', file: 'PDF · 1,2 Mo', state: 'Conforme' },
        { name: 'Carte d’identité de la gérante', file: 'Image · 640 Ko', state: 'Conforme' },
        { name: 'Attestation d’hygiène', file: 'PDF · expire dans 12 jours', state: 'À vérifier' },
      ],
    },
    {
      id: 'partner-2',
      type: 'restaurant',
      name: 'Le Palais du Ndolé',
      neighborhood: 'Bonanjo, Douala',
      contact: 'Patrick N.',
      phone: '+237 6 90 14 20 31',
      submitted: 'Reçu il y a 1 jour',
      status: 'pending',
      documents: [{ name: 'Registre du commerce', file: 'PDF · 980 Ko', state: 'Conforme' }],
    },
    {
      id: 'partner-3',
      type: 'courier',
      name: 'Gilles B.',
      neighborhood: 'Akwa, Douala',
      contact: 'Gilles B.',
      phone: '+237 6 78 22 17 09',
      submitted: 'Reçu il y a 1 jour',
      status: 'pending',
      documents: [
        { name: 'Pièce d’identité', file: 'Image · 430 Ko', state: 'Conforme' },
        { name: 'Permis de conduire', file: 'Image · 380 Ko', state: 'Conforme' },
      ],
    },
    {
      id: 'partner-4',
      type: 'restaurant',
      name: 'Saveurs d’Asie Akwa',
      neighborhood: 'Akwa, Douala',
      contact: 'Sandrine A.',
      phone: '+237 6 99 32 17 61',
      submitted: 'Reçu hier',
      status: 'approved',
      documents: [{ name: 'Registre du commerce', file: 'PDF · 1,1 Mo', state: 'Conforme' }],
    },
    {
      id: 'partner-5',
      type: 'courier',
      name: 'Jean D.',
      neighborhood: 'Bonamoussadi, Douala',
      contact: 'Jean D.',
      phone: '+237 6 85 10 55 42',
      submitted: 'Reçu hier',
      status: 'suspended',
      documents: [{ name: 'Pièce d’identité', file: 'Image · 520 Ko', state: 'Conforme' }],
    },
  ];

  const initialOrders = [
    { id: '2026-000875', restaurant: 'La Force du Poulet', customer: 'Emmanuel M.', status: 'PAID', total: 14500, updatedAt: '13:04', courier: 'En recherche' },
    { id: '2026-000872', restaurant: 'Chez Maman Ngono', customer: 'Nadine T.', status: 'PREPARING', total: 8500, updatedAt: '12:51', courier: 'À attribuer' },
    { id: '2026-000870', restaurant: 'Les Saveurs du Wouri', customer: 'Pauline N.', status: 'DELIVERING', total: 11000, updatedAt: '12:36', courier: 'Gilles B.' },
    { id: '2026-000866', restaurant: 'Le Palais du Ndolé', customer: 'Patrick F.', status: 'DELIVERED', total: 9200, updatedAt: '12:10', courier: 'Jean D.' },
    { id: '2026-000864', restaurant: 'La Force du Poulet', customer: 'Sonia K.', status: 'CANCELLED', total: 6800, updatedAt: '11:48', courier: 'Non attribué' },
  ];

  const metricsByPeriod = {
    today: [
      { label: 'Commandes du jour', value: '148' },
      { label: 'Chiffre d’affaires du jour', value: '1 284 500 FCFA' },
      { label: 'Délai moyen de livraison', value: '34 min' },
      { label: 'Taux d’annulation', value: '3,4 %' },
    ],
    week: [
      { label: 'Commandes sur 7 jours', value: '892' },
      { label: 'Chiffre d’affaires sur 7 jours', value: '7 540 000 FCFA' },
      { label: 'Délai moyen de livraison', value: '36 min' },
      { label: 'Taux d’annulation', value: '3,8 %' },
    ],
    month: [
      { label: 'Commandes du mois', value: '3 640' },
      { label: 'Chiffre d’affaires du mois', value: '30 218 000 FCFA' },
      { label: 'Délai moyen de livraison', value: '35 min' },
      { label: 'Taux d’annulation', value: '3,6 %' },
    ],
  };

  const orderBars = [
    { hour: '08 h', value: 24 }, { hour: '09 h', value: 36 }, { hour: '10 h', value: 30 },
    { hour: '11 h', value: 56 }, { hour: '12 h', value: 82 }, { hour: '13 h', value: 100 },
    { hour: '14 h', value: 68 }, { hour: '15 h', value: 40 }, { hour: '16 h', value: 28 },
    { hour: '17 h', value: 48 }, { hour: '18 h', value: 75 }, { hour: '19 h', value: 92 },
  ];

  function formatXaf(amount) {
    return `${new Intl.NumberFormat('fr-FR').format(amount)} FCFA`;
  }

  function StatusBadge({ children, kind = 'positive' }) {
    return (
      <span className={`admin-status admin-status--${kind}`}>
        <Icon name={kind === 'danger' ? 'close' : 'check'} size={15} />
        {children}
      </span>
    );
  }

  function PartnerStatus({ status }) {
    const labels = {
      pending: 'À valider',
      approved: 'Validé',
      refused: 'Refusé',
      suspended: 'Suspendu',
      deleted: 'Supprimé',
    };
    const kind = status === 'approved' ? 'positive' : status === 'pending' ? 'warning' : 'danger';
    return <StatusBadge kind={kind}>{labels[status] ?? 'État inconnu'}</StatusBadge>;
  }

  function ScopeNotice({ children }) {
    return (
      <div className="admin-scope-notice" role="status">
        <span className="admin-scope-notice__icon"><Icon name="clock" size={20} /></span>
        <div><strong>Fonctionnalité hors périmètre actuel</strong><p>{children}</p></div>
      </div>
    );
  }

  function ConfirmDialog({ title, description, reason, setReason, onCancel, onConfirm, confirmLabel, requiresReason }) {
    return (
      <div className="admin-dialog-backdrop">
        <section aria-labelledby="admin-dialog-title" aria-modal="true" className="admin-dialog" role="dialog">
          <h2 id="admin-dialog-title">{title}</h2>
          <p>{description}</p>
          {requiresReason && <label className="admin-field"><span>Motif <strong aria-hidden="true">*</strong></span><textarea autoFocus maxLength={500} onChange={(event) => setReason(event.target.value)} required rows={3} value={reason} /></label>}
          <div className="admin-dialog__actions"><Button onClick={onCancel} variant="outline">Annuler</Button><Button disabled={requiresReason && !reason.trim()} onClick={onConfirm} variant="danger">{confirmLabel}</Button></div>
        </section>
      </div>
    );
  }

  function Dashboard({ partners, orders, period, setPeriod, onNavigate }) {
    const pendingPartners = partners.filter((partner) => partner.status === 'pending').length;
    const unassignedDeliveries = orders.filter((order) => order.courier === 'En recherche' || order.courier === 'À attribuer').length;
    const actionCards = [
      { label: 'Partenaires à valider', count: pendingPartners, detail: 'Restaurants et livreurs', section: 'partners', icon: 'store', kind: 'warning' },
      { label: 'Courses sans livreur', count: unassignedDeliveries, detail: 'Commandes à surveiller', section: 'orders', icon: 'truck', kind: 'danger' },
      { label: 'Commandes à accepter', count: orders.filter((order) => order.status === 'PAID').length, detail: 'Paiement confirmé', section: 'orders', icon: 'receipt', kind: 'warning' },
    ];

    return (
      <section aria-labelledby="admin-dashboard-title">
        <div className="admin-page-heading admin-page-heading--dashboard">
          <div><p className="admin-eyebrow">Supervision de l’activité</p><h1 id="admin-dashboard-title">Tableau de bord</h1></div>
          <div aria-label="Période des indicateurs" className="admin-period-tabs">
            {[['today', 'Aujourd’hui'], ['week', '7 jours'], ['month', 'Ce mois']].map(([value, label]) => <button aria-pressed={period === value} key={value} onClick={() => setPeriod(value)} type="button">{label}</button>)}
          </div>
        </div>
        <h2 className="admin-subheading">À traiter maintenant</h2>
        <div className="admin-action-grid">
          {actionCards.map((card) => (
            <button className={`admin-action-card admin-action-card--${card.kind}`} key={card.label} onClick={() => onNavigate(card.section)} type="button">
              <span className="admin-action-card__icon"><Icon name={card.icon} size={22} /></span>
              <span className="admin-action-card__body"><strong>{card.label}</strong><small>{card.detail}</small></span>
              <span className="admin-action-card__count">{card.count}</span>
            </button>
          ))}
        </div>
        <div className="admin-metric-grid">
          {metricsByPeriod[period].map((metric) => <article className="admin-metric" key={metric.label}><span>{metric.label}</span><strong>{metric.value}</strong></article>)}
        </div>
        <section aria-labelledby="admin-chart-title" className="admin-chart-panel">
          <div className="admin-chart-panel__heading"><div><h2 id="admin-chart-title">Commandes par heure</h2><p>Évolution de l’activité sur la journée</p></div><span className="admin-chart-legend"><i aria-hidden="true" /> Commandes</span></div>
          <div aria-label="Graphique des commandes par heure" className="admin-chart" role="img">
            {orderBars.map((bar) => <div className="admin-chart__column" key={bar.hour}><div className="admin-chart__bar" style={{ height: `${bar.value}%` }} title={`${bar.hour} : ${bar.value} commandes`} /><span>{bar.hour}</span></div>)}
          </div>
        </section>
      </section>
    );
  }

  function AdminPage() {
    const routerNavigate = useNavigate();
    const [section, setSection] = useState('dashboard');
    const [period, setPeriod] = useState('today');
    const [partners, setPartners] = useState(initialPartners);
    const [orders] = useState(initialOrders);
    const [selectedPartnerId, setSelectedPartnerId] = useState('partner-1');
    const [partnerFilter, setPartnerFilter] = useState('pending');
    const [orderFilter, setOrderFilter] = useState('all');
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [dialog, setDialog] = useState(null);
    const [reason, setReason] = useState('');
    const [feedback, setFeedback] = useState('');

    const selectedPartner = partners.find((partner) => partner.id === selectedPartnerId) ?? null;
    const visiblePartners = partners.filter((partner) => partnerFilter === 'all'
      ? true
      : partnerFilter === 'pending'
        ? partner.status === 'pending'
        : partner.type === partnerFilter);
    const visibleOrders = orders.filter((order) => orderFilter === 'all' || order.status === orderFilter);

    function navigate(sectionId) {
      setSection(sectionId);
      setFeedback('');
      setSelectedOrder(null);
    }

    function changePartnerStatus(status) {
      if (!dialog?.partner) return;
      setPartners((current) => current.map((partner) => partner.id === dialog.partner.id
        ? { ...partner, status, rejectionReason: status === 'refused' ? reason.trim() : null }
        : partner));
      setSelectedPartnerId(dialog.partner.id);
      setFeedback(status === 'approved'
        ? `${dialog.partner.name} est validé. Le compte peut être activé.`
        : status === 'suspended'
          ? `${dialog.partner.name} est suspendu. Son accès est bloqué.`
          : status === 'deleted'
            ? `${dialog.partner.name} a été supprimé.`
            : `Demande refusée pour ${dialog.partner.name}.`);
      setDialog(null);
      setReason('');
    }

    function logout() {
      setAccessToken(null);
      routerNavigate('/connexion', { replace: true });
    }

    const sectionTitle = sections.find((item) => item.id === section)?.label ?? 'Tableau de bord';

    return (
      <main className="admin-app">
        <aside className="admin-sidebar">
          <a aria-label="LaTchopLaLa, accueil" className="admin-brand" href="/"><img alt="LaTchop Là Là" src="/latchoplala-logo.jpeg" /></a>
          <span className="admin-sidebar__label">Administration</span>
          <nav aria-label="Navigation administrateur" className="admin-nav">
            {sections.map((item) => <button aria-current={section === item.id ? 'page' : undefined} className={section === item.id ? 'is-active' : ''} key={item.id} onClick={() => navigate(item.id)} type="button"><Icon name={item.icon} size={19} /><span>{item.label}</span>{item.id === 'partners' && partners.filter((partner) => partner.status === 'pending').length > 0 && <span className="admin-nav__count">{partners.filter((partner) => partner.status === 'pending').length}</span>}</button>)}
          </nav>
          <div className="admin-account"><span className="admin-avatar">AD</span><span><strong>Administrateur</strong><small>Douala</small></span></div>
        </aside>

        <div className="admin-main">
          <header className="admin-topbar">
            <a aria-label="LaTchopLaLa, accueil" className="admin-brand admin-brand--mobile" href="/"><img alt="LaTchop Là Là" src="/latchoplala-logo.jpeg" /></a>
            <div><span className="admin-topbar__eyebrow">Back-office</span><strong>{sectionTitle}</strong></div>
            <span className="admin-topbar__location"><Icon name="pin" size={16} /> Douala</span>
            <button aria-label="Se déconnecter" className="admin-logout" onClick={logout} title="Se déconnecter" type="button"><Icon name="logout" size={19} /><span>Déconnexion</span></button>
          </header>
          <div className="admin-mobile-nav" aria-label="Navigation administrateur mobile">
            {sections.map((item) => <button aria-current={section === item.id ? 'page' : undefined} className={section === item.id ? 'is-active' : ''} key={item.id} onClick={() => navigate(item.id)} type="button"><Icon name={item.icon} size={18} /><span>{item.label}</span></button>)}
          </div>

          <div className="admin-content">
            {feedback && <p className="admin-feedback" role="status">{feedback}</p>}

            {section === 'dashboard' && <Dashboard onNavigate={navigate} orders={orders} partners={partners} period={period} setPeriod={setPeriod} />}

            {section === 'orders' && (
              <section aria-labelledby="admin-orders-title">
                <div className="admin-page-heading"><div><p className="admin-eyebrow">Supervision des commandes</p><h1 id="admin-orders-title">Commandes</h1><p>Consultez les commandes et leur état d’avancement.</p></div></div>
                <div className="admin-filter-row">
                  <label className="admin-field admin-order-filter"><span>Filtrer par statut</span><select onChange={(event) => setOrderFilter(event.target.value)} value={orderFilter}><option value="all">Toutes les commandes</option>{Object.entries(ORDER_STATUS_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
                  <span className="admin-result-count">{visibleOrders.length} commande{visibleOrders.length === 1 ? '' : 's'}</span>
                </div>
                <div className="admin-order-list">
                  {visibleOrders.map((order) => (
                    <article className="admin-order-row" key={order.id}>
                      <div className="admin-order-row__main"><strong>Commande n° {order.id}</strong><span>{order.restaurant} · {order.customer}</span><small>Mise à jour à {order.updatedAt}</small></div>
                      <StatusBadge kind={['CANCELLED', 'REFUSED', 'PAYMENT_FAILED'].includes(order.status) ? 'danger' : 'positive'}>{ORDER_STATUS_LABELS[order.status]}</StatusBadge>
                      <strong className="admin-order-row__amount">{formatXaf(order.total)}</strong>
                      <Button onClick={() => setSelectedOrder(order)} variant="outline">Voir le détail</Button>
                    </article>
                  ))}
                  {!visibleOrders.length && <div className="admin-empty"><h2>Aucune commande pour ce filtre</h2><p>Choisissez un autre statut pour continuer.</p></div>}
                </div>
              </section>
            )}

            {section === 'partners' && (
              <section aria-labelledby="admin-partners-title">
                <div className="admin-page-heading"><div><p className="admin-eyebrow">Comptes professionnels</p><h1 id="admin-partners-title">Validation des partenaires</h1><p>Un partenaire reste inactif tant que son dossier n’est pas validé.</p></div><div className="admin-partner-counts"><span><strong>{partners.filter((partner) => partner.type === 'restaurant').length}</strong> Restaurants</span><span><strong>{partners.filter((partner) => partner.type === 'courier').length}</strong> Livreurs</span></div></div>
                <div className="admin-partner-filters" aria-label="Filtrer les partenaires">
                  {[['pending', 'À valider'], ['restaurant', 'Restaurants'], ['courier', 'Livreurs'], ['all', 'Tous']].map(([value, label]) => <button aria-pressed={partnerFilter === value} key={value} onClick={() => { setPartnerFilter(value); const first = partners.find((partner) => value === 'all' ? true : value === 'pending' ? partner.status === 'pending' : partner.type === value); setSelectedPartnerId(first?.id ?? ''); }} type="button">{label}{value === 'pending' && <span>{partners.filter((partner) => partner.status === 'pending').length}</span>}</button>)}
                </div>
                <div className="admin-partners-layout">
                  <div aria-label="Liste des partenaires" className="admin-partner-list">
                    <div className="admin-partner-list__heading"><strong>Partenaires</strong><span>{visiblePartners.length} dossier{visiblePartners.length === 1 ? '' : 's'}</span></div>
                    {visiblePartners.map((partner) => (
                      <button aria-pressed={selectedPartnerId === partner.id} className="admin-partner-list__item" key={partner.id} onClick={() => setSelectedPartnerId(partner.id)} type="button">
                        <span className={`admin-partner-avatar admin-partner-avatar--${partner.type}`}>{partner.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span>
                        <span className="admin-partner-list__text"><strong>{partner.name}</strong><small>{partner.neighborhood} · {partner.type === 'restaurant' ? 'Restaurant' : 'Livreur'}</small></span>
                        <PartnerStatus status={partner.status} />
                      </button>
                    ))}
                    {!visiblePartners.length && <div className="admin-empty admin-empty--compact">Aucun partenaire dans cette liste.</div>}
                  </div>
                  {selectedPartner ? (
                    <article className="admin-partner-detail">
                      <div className="admin-partner-detail__heading">
                        <span className={`admin-partner-avatar admin-partner-avatar--large admin-partner-avatar--${selectedPartner.type}`}>{selectedPartner.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span>
                        <div><h2>{selectedPartner.name}</h2><p>{selectedPartner.type === 'restaurant' ? 'Restaurant partenaire' : 'Dossier livreur'} · {selectedPartner.neighborhood}</p></div>
                        <PartnerStatus status={selectedPartner.status} />
                      </div>
                      <div className="admin-partner-facts"><div><span>Contact</span><strong>{selectedPartner.contact}</strong></div><div><span>Téléphone</span><a href={`tel:${selectedPartner.phone.replaceAll(' ', '')}`}>{selectedPartner.phone}</a></div><div><span>Demande reçue</span><strong>{selectedPartner.submitted}</strong></div></div>
                      {selectedPartner.rejectionReason && <p className="admin-rejection-reason"><strong>Motif du refus :</strong> {selectedPartner.rejectionReason}</p>}
                      <h3 className="admin-documents-title">Pièces justificatives</h3>
                      <div className="admin-document-list">
                        {selectedPartner.documents.map((document) => <div className="admin-document" key={document.name}><span className="admin-document__icon"><Icon name="receipt" size={18} /></span><span className="admin-document__text"><strong>{document.name}</strong><small>{document.file}</small></span><StatusBadge kind={document.state === 'Conforme' ? 'positive' : 'warning'}>{document.state}</StatusBadge><button aria-label={`Ouvrir ${document.name}`} className="admin-document__open" onClick={() => setFeedback(`Aperçu simulé : ${document.name}. Le document sera fourni par l’API.`)} type="button">Ouvrir</button></div>)}
                      </div>
                      <div className="admin-partner-actions">
                        {selectedPartner.status === 'pending' ? <><Button onClick={() => { setReason(''); setDialog({ kind: 'approve', partner: selectedPartner }); }} variant="secondary">Valider le dossier</Button><Button onClick={() => { setReason(''); setDialog({ kind: 'refuse', partner: selectedPartner }); }} variant="outline">Refuser</Button></> : selectedPartner.status === 'approved' ? <Button onClick={() => setDialog({ kind: 'suspend', partner: selectedPartner })} variant="danger">Suspendre le compte</Button> : selectedPartner.status === 'suspended' ? <Button onClick={() => setDialog({ kind: 'approve', partner: selectedPartner })} variant="secondary">Réactiver le compte</Button> : null}
                        {selectedPartner.status !== 'deleted' && <Button onClick={() => setDialog({ kind: 'delete', partner: selectedPartner })} variant="outline">Supprimer le compte</Button>}
                      </div>
                    </article>
                  ) : <div className="admin-empty"><h2>Aucun partenaire sélectionné</h2><p>Choisissez un dossier dans la liste.</p></div>}
                </div>
              </section>
            )}

            {section === 'payments' && <section aria-labelledby="admin-payments-title"><div className="admin-page-heading"><div><p className="admin-eyebrow">Transactions</p><h1 id="admin-payments-title">Paiements</h1></div></div><ScopeNotice>La consultation financière détaillée et les écrans de remboursement F-33/F-34 ne font pas partie du périmètre actuel.</ScopeNotice></section>}
            {section === 'claims' && <section aria-labelledby="admin-claims-title"><div className="admin-page-heading"><div><p className="admin-eyebrow">Service client</p><h1 id="admin-claims-title">Réclamations</h1></div></div><ScopeNotice>Le traitement des réclamations F-56 est optionnel et n’est pas inclus dans le périmètre actuel.</ScopeNotice></section>}
            {section === 'promotions' && <section aria-labelledby="admin-promotions-title"><div className="admin-page-heading"><div><p className="admin-eyebrow">Paramètres commerciaux</p><h1 id="admin-promotions-title">Promos et frais</h1></div></div><ScopeNotice>Les codes promo et le paramétrage des frais F-53 sont hors périmètre actuel. Aucun montant ni règle de frais n’est simulé ici.</ScopeNotice></section>}
          </div>
        </div>

        {selectedOrder && <div className="admin-dialog-backdrop"><section aria-labelledby="admin-order-detail-title" aria-modal="true" className="admin-dialog admin-order-detail" role="dialog"><div className="admin-dialog__heading"><div><p className="admin-eyebrow">Détail de commande</p><h2 id="admin-order-detail-title">N° {selectedOrder.id}</h2></div><button aria-label="Fermer le détail" className="admin-icon-close" onClick={() => setSelectedOrder(null)} type="button"><Icon name="close" size={20} /></button></div><dl className="admin-detail-list"><div><dt>Restaurant</dt><dd>{selectedOrder.restaurant}</dd></div><div><dt>Client</dt><dd>{selectedOrder.customer}</dd></div><div><dt>Statut</dt><dd><StatusBadge>{ORDER_STATUS_LABELS[selectedOrder.status]}</StatusBadge></dd></div><div><dt>Livreur</dt><dd>{selectedOrder.courier}</dd></div><div><dt>Dernière mise à jour</dt><dd>{selectedOrder.updatedAt}</dd></div><div><dt>Total</dt><dd>{formatXaf(selectedOrder.total)}</dd></div></dl><p className="admin-detail-note">Les détails et changements sont fournis par les services de commande et de livraison lorsqu’ils seront branchés à l’API.</p><Button onClick={() => setSelectedOrder(null)} variant="outline">Fermer</Button></section></div>}

        {dialog && <ConfirmDialog confirmLabel={dialog.kind === 'approve' ? 'Confirmer la validation' : dialog.kind === 'refuse' ? 'Confirmer le refus' : dialog.kind === 'suspend' ? 'Suspendre le compte' : 'Supprimer le compte'} description={dialog.kind === 'approve' ? `${dialog.partner.name} pourra accéder à son espace après validation.` : dialog.kind === 'refuse' ? `La demande de ${dialog.partner.name} sera refusée. Le motif sera conservé avec le dossier.` : dialog.kind === 'suspend' ? `${dialog.partner.name} ne pourra plus se connecter tant que son compte est suspendu.` : `${dialog.partner.name} et son accès seront supprimés. Cette action est irréversible.`} onCancel={() => { setDialog(null); setReason(''); }} onConfirm={() => changePartnerStatus(dialog.kind === 'approve' ? 'approved' : dialog.kind === 'suspend' ? 'suspended' : dialog.kind === 'delete' ? 'deleted' : 'refused')} reason={reason} requiresReason={dialog.kind === 'refuse'} setReason={setReason} title={dialog.kind === 'approve' ? 'Valider ce dossier ?' : dialog.kind === 'refuse' ? 'Refuser cette demande ?' : dialog.kind === 'suspend' ? 'Suspendre ce compte ?' : 'Supprimer ce compte ?'} />}
      </main>
    );
  }

  export const adminRoutes = [
    { path: '/admin', element: <RoleGate role="ADMIN"><AdminPage /></RoleGate> },
  ];
>>>>>>> origin/main
