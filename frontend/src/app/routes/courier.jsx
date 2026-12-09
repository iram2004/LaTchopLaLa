<<<<<<< HEAD
// Espace livreur sous /livreur (role COURIER uniquement).
import { CourierPage } from '../../features/courier/CourierPage.jsx';
import { RoleGate } from '../providers.jsx';
=======
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../shared/components/Button.jsx';
import { Icon } from '../../shared/components/Icon.jsx';
import { setAccessToken } from '../../shared/api/client.js';
import { RoleGate } from '../providers.jsx';

const initialOffers = [
  {
    id: 'course-875',
    number: '2026-000875',
    restaurant: 'La Force du Poulet',
    pickupArea: 'Akwa, rue Joss',
    deliveryArea: 'Bonamoussadi, rue des Flamboyants',
    distance: '4,6 km',
    pickupDistance: '1,2 km du restaurant',
    deliveryDistance: '3,4 km jusqu’au client',
    amount: 1200,
    payment: 'Payée en ligne',
    customer: 'Emmanuel',
    address: 'Bonamoussadi, rue des Flamboyants, près du rond-point',
    phone: '+237 6 70 12 34 56',
    note: 'Appelez à votre arrivée, portail vert.',
    claimConflict: false,
  },
  {
    id: 'course-876',
    number: '2026-000876',
    restaurant: 'Chez Maman Ngono',
    pickupArea: 'Makepe, Carrefour Petit Pays',
    deliveryArea: 'Akwa, boulevard de la Liberté',
    distance: '6,1 km',
    pickupDistance: '2 km du restaurant',
    deliveryDistance: '4,1 km jusqu’au client',
    amount: 1500,
    payment: 'Payée en ligne',
    customer: 'Nadine',
    address: 'Akwa, boulevard de la Liberté, immeuble gris',
    phone: '+237 6 91 23 45 67',
    note: 'Sonner au portail principal.',
    claimConflict: true,
  },
];

const completedCourses = [
  {
    number: '2026-000861',
    restaurant: 'Les Saveurs du Wouri',
    deliveryArea: 'Deido, entrée Bessengue',
    distance: '3,8 km',
    completedAt: 'Aujourd’hui, 11:42',
  },
];

const tabs = [
  { id: 'courses', label: 'Courses', icon: 'truck' },
  { id: 'active', label: 'En cours', icon: 'clock' },
  { id: 'history', label: 'Historique', icon: 'check' },
  { id: 'profile', label: 'Profil', icon: 'shield' },
];

function formatXaf(amount) {
  return `${new Intl.NumberFormat('fr-FR').format(amount)} FCFA`;
}

function StatusMark({ children, kind = 'positive' }) {
  return (
    <span className={`courier-status courier-status--${kind}`}>
      <Icon name={kind === 'error' ? 'close' : 'check'} size={15} />
      {children}
    </span>
  );
}

function Feedback({ children, kind = 'success' }) {
  return (
    <p className={`courier-feedback courier-feedback--${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      {children}
    </p>
  );
}

function OfferCard({ offer, onAccept }) {
  return (
    <article className="courier-offer">
      <div className="courier-offer__topline">
        <span className="courier-offer__label">Course proposée</span>
        <StatusMark>{offer.payment}</StatusMark>
      </div>
      <h2>{offer.restaurant}</h2>
      <p className="courier-offer__number">Commande n° {offer.number}</p>
      <div className="courier-route" aria-label="Trajet de la course">
        <div className="courier-route__point">
          <span className="courier-route__marker courier-route__marker--pickup" aria-hidden="true" />
          <div>
            <span className="courier-route__caption">Retrait · {offer.pickupDistance}</span>
            <strong>{offer.pickupArea}</strong>
          </div>
        </div>
        <div className="courier-route__point">
          <span className="courier-route__marker courier-route__marker--delivery" aria-hidden="true" />
          <div>
            <span className="courier-route__caption">Livraison · {offer.deliveryDistance}</span>
            <strong>{offer.deliveryArea}</strong>
          </div>
        </div>
      </div>
      <div className="courier-offer__details">
        <span><Icon name="pin" size={17} /> Trajet estimé : {offer.distance}</span>
        <strong>{formatXaf(offer.amount)}</strong>
      </div>
      <Button className="courier-primary-action" onClick={() => onAccept(offer)}>
        Accepter la course <Icon name="arrowRight" size={18} />
      </Button>
    </article>
  );
}

function DeliveryProgress({ stage }) {
  const steps = [
    { id: 'pickup', label: 'À récupérer' },
    { id: 'delivery', label: 'Récupérée · en livraison' },
    { id: 'confirmation', label: 'Livrée' },
  ];
  const activeIndex = steps.findIndex((step) => step.id === stage);

  return (
    <ol aria-label="Étapes de livraison" className="courier-progress">
      {steps.map((step, index) => (
        <li className={index <= activeIndex ? 'is-complete' : ''} key={step.id}>
          <span aria-hidden="true" className="courier-progress__dot">
            {index < activeIndex ? <Icon name="check" size={14} /> : index + 1}
          </span>
          <span>{step.label}</span>
        </li>
      ))}
    </ol>
  );
}

function ActiveCourse({ course, stage, code, setCode, onNext, onConfirm }) {
  const codeIsValid = /^\d{4}$/.test(code);

  return (
    <section aria-labelledby="courier-active-title" className="courier-panel courier-active">
      <div className="courier-panel__heading">
        <div>
          <p className="courier-eyebrow">Commande n° {course.number}</p>
          <h2 id="courier-active-title">{course.restaurant}</h2>
        </div>
        <StatusMark kind="warning">{stage === 'pickup' ? 'À récupérer' : 'En livraison'}</StatusMark>
      </div>
      <DeliveryProgress stage={stage} />
      <div className="courier-active__address">
        <span className="courier-active__icon"><Icon name="pin" size={19} /></span>
        <div>
          <span className="courier-route__caption">Adresse de livraison</span>
          <strong>{course.address}</strong>
        </div>
      </div>
      <a className="courier-contact" href={`tel:${course.phone.replaceAll(' ', '')}`}>
        <Icon name="phone" size={18} /> Appeler {course.customer} · {course.phone}
      </a>
      <p className="courier-customer-note"><strong>Note du client :</strong> {course.note}</p>
      <div className="courier-active__payment">
        <StatusMark>{course.payment}</StatusMark>
        <span>Distance : {course.distance}</span>
      </div>
      {stage === 'pickup' && (
        <Button className="courier-primary-action courier-primary-action--large" onClick={onNext}>
          Confirmer la récupération <Icon name="arrowRight" size={19} />
        </Button>
      )}
      {stage === 'delivery' && (
        <div className="courier-code-entry">
          <label htmlFor="delivery-code">Code de livraison à 4 chiffres</label>
          <input
            autoComplete="one-time-code"
            aria-describedby="delivery-code-hint"
            id="delivery-code"
            inputMode="numeric"
            maxLength={4}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 4))}
            pattern="[0-9]{4}"
            placeholder="0000"
            value={code}
          />
          <span id="delivery-code-hint">Demandez le code au client à la remise de la commande.</span>
          <Button
            className="courier-primary-action courier-primary-action--large"
            disabled={!codeIsValid}
            onClick={onConfirm}
          >
            Confirmer la livraison <Icon name="check" size={19} />
          </Button>
        </div>
      )}
    </section>
  );
}
>>>>>>> origin/main

export const courierRoutes = [
  {
    path: '/livreur',
<<<<<<< HEAD
    element: (
      <RoleGate role="COURIER">
        <CourierPage />
      </RoleGate>
    ),
=======
    element: <RoleGate role="COURIER"><CourierPage /></RoleGate>,
>>>>>>> origin/main
  },
];

function CourierPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('courses');
  const [available, setAvailable] = useState(true);
  const [offers, setOffers] = useState(initialOffers);
  const [activeCourse, setActiveCourse] = useState(null);
  const [stage, setStage] = useState('pickup');
  const [code, setCode] = useState('');
  const [history, setHistory] = useState(completedCourses);
  const [feedback, setFeedback] = useState(null);

  function acceptCourse(offer) {
    setFeedback(null);
    if (!available) {
      setFeedback({ kind: 'error', text: 'Passez en ligne pour accepter une course.' });
      return;
    }
    if (offer.claimConflict) {
      setOffers((current) => current.filter((item) => item.id !== offer.id));
      setFeedback({
        kind: 'error',
        text: 'Cette course vient d’être attribuée à un autre livreur. La liste a été actualisée.',
      });
      return;
    }
    if (activeCourse) {
      setFeedback({ kind: 'error', text: 'Terminez votre course en cours avant d’en accepter une autre.' });
      return;
    }
    setOffers((current) => current.filter((item) => item.id !== offer.id));
    setActiveCourse(offer);
    setStage('pickup');
    setTab('active');
    setFeedback({ kind: 'success', text: `Course n° ${offer.number} acceptée.` });
  }

  function confirmDelivery() {
    if (!/^\d{4}$/.test(code)) return;
    const finished = {
      number: activeCourse.number,
      restaurant: activeCourse.restaurant,
      deliveryArea: activeCourse.deliveryArea,
      distance: activeCourse.distance,
      completedAt: 'À l’instant',
    };
    setHistory((current) => [finished, ...current]);
    setActiveCourse(null);
    setCode('');
    setStage('pickup');
    setTab('history');
    setFeedback({ kind: 'success', text: `Livraison de la commande n° ${finished.number} confirmée.` });
  }

  function logout() {
    setAccessToken(null);
    navigate('/connexion', { replace: true });
  }

  return (
    <main className="courier-app">
      <header className="courier-header">
        <a aria-label="LaTchopLaLa, accueil" className="courier-brand" href="/">
          <img alt="LaTchop Là Là" height="46" src="/latchoplala-logo.jpeg" width="146" />
        </a>
        <div className="courier-header__profile">
          <span className="courier-avatar" aria-hidden="true">EM</span>
          <span><strong>Emmanuel</strong><small>Livreur · Douala</small></span>
        </div>
        <button
          aria-pressed={available}
          className={`courier-availability${available ? ' is-online' : ''}`}
          onClick={() => {
            setAvailable((current) => !current);
            setFeedback({
              kind: 'success',
              text: available ? 'Vous êtes maintenant hors ligne.' : 'Vous êtes maintenant en ligne.',
            });
          }}
          type="button"
        >
          <span aria-hidden="true" className="courier-availability__dot" />
          {available ? 'En ligne' : 'Hors ligne'}
          <span aria-hidden="true" className="courier-availability__switch" />
        </button>
      </header>

      <div className="courier-content">
        {feedback && <Feedback kind={feedback.kind}>{feedback.text}</Feedback>}
        {tab === 'courses' && (
          <section aria-labelledby="courier-offers-title">
            <div className="courier-page-heading">
              <div>
                <p className="courier-eyebrow">Vendredi 27 novembre</p>
                <h1 id="courier-offers-title">Courses disponibles</h1>
              </div>
              <span className="courier-count">{offers.length} proposition{offers.length === 1 ? '' : 's'}</span>
            </div>
            {!available && (
              <div className="courier-empty courier-empty--notice">
                <strong>Vous êtes hors ligne</strong>
                <p>Activez votre disponibilité pour recevoir et accepter des courses.</p>
              </div>
            )}
            {offers.length > 0 ? (
              <div className="courier-offer-list">
                {offers.map((offer) => <OfferCard key={offer.id} offer={offer} onAccept={acceptCourse} />)}
              </div>
            ) : available ? (
              <div className="courier-empty">
                <span aria-hidden="true" className="courier-empty__icon"><Icon name="truck" size={25} /></span>
                <h2>Aucune course pour le moment</h2>
                <p>Les nouvelles propositions de votre zone apparaîtront ici.</p>
              </div>
            ) : null}
          </section>
        )}

        {tab === 'active' && (
          <section aria-labelledby="courier-active-page-title">
            <div className="courier-page-heading">
              <div>
                <p className="courier-eyebrow">Votre tournée</p>
                <h1 id="courier-active-page-title">Course en cours</h1>
              </div>
            </div>
            {activeCourse ? (
              <ActiveCourse
                code={code}
                course={activeCourse}
                onConfirm={confirmDelivery}
                onNext={() => {
                  setStage('delivery');
                  setFeedback({ kind: 'success', text: 'Récupération confirmée. Vous pouvez commencer la livraison.' });
                }}
                setCode={setCode}
                stage={stage}
              />
            ) : (
              <div className="courier-empty">
                <span aria-hidden="true" className="courier-empty__icon"><Icon name="clock" size={25} /></span>
                <h2>Aucune course en cours</h2>
                <p>Acceptez une course disponible pour commencer votre tournée.</p>
                <Button onClick={() => setTab('courses')} variant="outline">Voir les courses</Button>
              </div>
            )}
          </section>
        )}

        {tab === 'history' && (
          <section aria-labelledby="courier-history-title">
            <div className="courier-page-heading">
              <div>
                <p className="courier-eyebrow">Vos livraisons terminées</p>
                <h1 id="courier-history-title">Historique</h1>
              </div>
            </div>
            {history.length ? (
              <div className="courier-history-list">
                {history.map((item) => (
                  <article className="courier-history-item" key={item.number}>
                    <span className="courier-history-item__icon"><Icon name="check" size={19} /></span>
                    <div>
                      <strong>{item.restaurant}</strong>
                      <span>Commande n° {item.number} · {item.completedAt}</span>
                      <span>{item.deliveryArea} · {item.distance}</span>
                    </div>
                    <StatusMark>Livrée</StatusMark>
                  </article>
                ))}
              </div>
            ) : (
              <div className="courier-empty"><h2>Aucune livraison terminée</h2><p>Vos courses terminées apparaîtront ici.</p></div>
            )}
          </section>
        )}

        {tab === 'profile' && (
          <section aria-labelledby="courier-profile-title">
            <div className="courier-page-heading">
              <div><p className="courier-eyebrow">Votre compte</p><h1 id="courier-profile-title">Profil</h1></div>
            </div>
            <div className="courier-panel courier-profile">
              <span className="courier-avatar courier-avatar--large" aria-hidden="true">EM</span>
              <div><h2>Emmanuel M.</h2><p>Livreur · Douala</p><a href="tel:+237670123456"><Icon name="phone" size={17} /> +237 6 70 12 34 56</a></div>
            </div>
            <button className="courier-logout" onClick={logout} type="button">Se déconnecter</button>
          </section>
        )}
      </div>

      <nav aria-label="Navigation livreur" className="courier-bottom-nav">
        {tabs.map((item) => (
          <button
            aria-current={tab === item.id ? 'page' : undefined}
            className={tab === item.id ? 'is-active' : ''}
            key={item.id}
            onClick={() => {
              setTab(item.id);
              setFeedback(null);
            }}
            type="button"
          >
            <Icon name={item.icon} size={21} />
            <span>{item.label}</span>
            {item.id === 'active' && activeCourse && <span className="courier-nav-badge">1</span>}
          </button>
        ))}
      </nav>
    </main>
  );
}
