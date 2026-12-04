import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AuthHeader, Footer } from './LandingPage.jsx';
import { useCart } from '../cart/CartContext.jsx';
import { mockMenusByCategory, mockRestaurants } from '../../mocks/restaurants.js';
import { Button } from '../../shared/components/Button.jsx';
import { Icon } from '../../shared/components/Icon.jsx';

function formatXaf(amount) {
  return `${new Intl.NumberFormat('fr-FR').format(amount)} FCFA`;
}

function DishCustomization({ dish, onAdd }) {
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [confirmReplacement, setConfirmReplacement] = useState(false);
  const [feedback, setFeedback] = useState('');

  function addToCart(replaceExisting = false) {
    const result = onAdd({ dish, quantity, notes, replaceExisting });
    if (result === 'replace-required') {
      setConfirmReplacement(true);
    } else if (result === 'added') {
      setConfirmReplacement(false);
      setFeedback(`${quantity} × ${dish.name} ajouté${quantity > 1 ? 's' : ''} au panier.`);
    } else if (result === 'error') {
      setFeedback('L’ajout au panier a échoué. Veuillez réessayer.');
    }
  }

  return (
    <details className="menu-dish__customization">
      <summary className="button button--outline menu-dish__button">Personnaliser</summary>
      <div className="menu-dish__customization-content">
        <label className="dish-customization__notes" htmlFor={`dish-notes-${dish.id}`}>
          <span>Une préférence pour la préparation ? (facultatif)</span>
          <textarea
            id={`dish-notes-${dish.id}`}
            maxLength={300}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Ex. piment à part, sauce séparée"
            value={notes}
          />
          <small>300 caractères maximum. Évitez d’indiquer des informations personnelles.</small>
        </label>

        <div className="dish-customization__quantity">
          <span>Quantité</span>
          <div aria-label="Quantité choisie" className="quantity-control">
            <button
              aria-label="Retirer une unité"
              disabled={quantity <= 1}
              onClick={() => setQuantity((current) => Math.max(1, current - 1))}
              type="button"
            >
              −
            </button>
            <output aria-live="polite">{quantity}</output>
            <button
              aria-label="Ajouter une unité"
              onClick={() => setQuantity((current) => current + 1)}
              type="button"
            >
              +
            </button>
          </div>
        </div>

        {confirmReplacement && (
          <div aria-live="assertive" className="cart-replacement">
            <strong>Votre panier contient des articles d’un autre restaurant.</strong>
            <p>Pour ajouter ce plat, il faut vider le panier actuel.</p>
            <div className="cart-replacement__actions">
              <Button onClick={() => setConfirmReplacement(false)} variant="outline">
                Garder mon panier
              </Button>
              <Button onClick={() => addToCart(true)}>Vider et ajouter</Button>
            </div>
          </div>
        )}

        {feedback && (
          <p aria-live="polite" className="dish-customization__feedback" role="status">
            {feedback}
          </p>
        )}
        <Button onClick={() => addToCart(false)}>
          Ajouter · {formatXaf(dish.priceXaf * quantity)}
        </Button>
      </div>
    </details>
  );
}

export function RestaurantMenuPage() {
  const navigate = useNavigate();
  const { restaurantId } = useParams();
  const { addItem, storageError } = useCart();

  const restaurant = useMemo(
    () => mockRestaurants.find((item) => item.id === restaurantId),
    [restaurantId],
  );
  const menuCategories = restaurant
    ? mockMenusByCategory[restaurant.category] ?? []
    : [];

  function handleAuthClick(intent) {
    navigate(intent === 'signup' ? '/inscription' : '/connexion');
  }

  function handleAddItem({ dish, quantity, notes, replaceExisting }) {
    try {
      const result = addItem(
        {
          restaurantId: restaurant.id,
          restaurantName: restaurant.name,
          dish,
          quantity,
          notes,
        },
        { replaceExisting },
      );

      return result;
    } catch (error) {
      if (error instanceof DOMException) {
        return 'error';
      }
      throw error;
    }
  }

  return (
    <>
      <AuthHeader onAuthClick={handleAuthClick} />
      <main className="restaurant-detail-page">
        <div className="page-container restaurant-detail__container">
          <nav aria-label="Fil d’Ariane" className="restaurant-breadcrumb">
            <Link to="/restaurants">Restaurants</Link>
            <span aria-hidden="true">/</span>
            <span>{restaurant?.name ?? 'Restaurant introuvable'}</span>
          </nav>

          {restaurant ? (
            <>
              <header className="restaurant-detail__hero">
                <img
                  alt={restaurant.imageAlt}
                  className="restaurant-detail__image"
                  decoding="async"
                  fetchpriority="high"
                  src={restaurant.image}
                />
                <div className="restaurant-detail__overview">
                  <p className="restaurant-detail__eyebrow">
                    {restaurant.city} · {restaurant.category}
                  </p>
                  <h1>{restaurant.name}</h1>
                  <p className="restaurant-detail__tags">{restaurant.tags.join(' · ')}</p>
                  <div className="restaurant-detail__metrics">
                    <span aria-label={`Note : ${restaurant.rating} sur 5`}>
                      <Icon name="star" size={17} />
                      {restaurant.rating}
                    </span>
                    <span>
                      <Icon name="clock" size={17} />
                      {restaurant.eta}
                    </span>
                    <span>
                      <Icon name="truck" size={17} />
                      Frais selon la zone
                    </span>
                  </div>
                  <p className="restaurant-detail__sample-note">
                    Informations, horaires, plats et prix de démonstration.
                  </p>
                </div>
              </header>

              <section aria-label="Informations pratiques" className="restaurant-detail__info">
                <article>
                  <span className="restaurant-detail__info-icon">
                    <Icon name="clock" size={20} />
                  </span>
                  <div>
                    <h2>Horaires indicatifs</h2>
                    <p>{restaurant.openingHours}</p>
                  </div>
                </article>
                <article>
                  <span className="restaurant-detail__info-icon">
                    <Icon name="pin" size={20} />
                  </span>
                  <div>
                    <h2>Quartiers desservis à titre d’exemple</h2>
                    <p>{restaurant.neighborhoods.join(' · ')}</p>
                  </div>
                </article>
              </section>

              <section aria-labelledby="restaurant-menu-title" className="restaurant-menu">
                <div className="restaurant-menu__heading">
                  <div>
                    <p className="restaurant-detail__eyebrow">À découvrir</p>
                    <h2 id="restaurant-menu-title">La carte</h2>
                  </div>
                  {menuCategories.length > 1 && (
                    <nav aria-label="Catégories du menu" className="restaurant-menu__nav">
                      {menuCategories.map((category) => (
                        <a href={`#menu-${category.id}`} key={category.id}>
                          {category.name}
                        </a>
                      ))}
                    </nav>
                  )}
                </div>

                {storageError && (
                  <p className="restaurant-feedback restaurant-feedback--error" role="alert">
                    {storageError}
                  </p>
                )}

                {menuCategories.length > 0 ? (
                  menuCategories.map((category) => (
                    <section
                      aria-labelledby={`menu-${category.id}`}
                      className="restaurant-menu__category"
                      id={`menu-${category.id}`}
                      key={category.id}
                    >
                      <h3>{category.name}</h3>
                      <div className="restaurant-menu__dishes">
                        {category.dishes.map((dish) => (
                          <article className="menu-dish" key={dish.id}>
                            <div className="menu-dish__copy">
                              <h4>{dish.name}</h4>
                              <p>{dish.description}</p>
                              <strong>{formatXaf(dish.priceXaf)}</strong>
                            </div>
                            <DishCustomization dish={dish} onAdd={handleAddItem} />
                          </article>
                        ))}
                      </div>
                    </section>
                  ))
                ) : (
                  <p className="restaurant-feedback" role="status">
                    Le menu de ce restaurant n’est pas encore disponible.
                  </p>
                )}

                <p className="restaurant-detail__sample-note">
                  Les plats et prix affichés sont des exemples remplaçables. Les frais de livraison
                  sont calculés selon la zone par le service de commande.
                </p>
              </section>
            </>
          ) : (
            <section aria-labelledby="restaurant-not-found" className="restaurant-not-found">
              <h1 id="restaurant-not-found">Restaurant introuvable</h1>
              <p>Cette adresse ne correspond à aucun restaurant du catalogue.</p>
              <Button href="/restaurants">Retour au catalogue</Button>
            </section>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
