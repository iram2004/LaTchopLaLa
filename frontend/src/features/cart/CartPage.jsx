import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthHeader, Footer } from '../catalog/LandingPage.jsx';
import { useCart } from './CartContext.jsx';
import { Button } from '../../shared/components/Button.jsx';
import { Icon } from '../../shared/components/Icon.jsx';

function formatXaf(amount) {
  return `${new Intl.NumberFormat('fr-FR').format(amount)} FCFA`;
}

function storageFailureMessage() {
  return 'La modification du panier n’a pas pu être enregistrée dans ce navigateur. Réessayez.';
}

export function CartPage() {
  const navigate = useNavigate();
  const {
    cart,
    itemCount,
    subtotalXaf,
    storageError,
    updateQuantity,
    removeItem,
    updateRestaurantNote,
  } = useCart();
  const [restaurantNote, setRestaurantNote] = useState(cart.restaurantNote);
  const [feedback, setFeedback] = useState(null);

  function handleAuthClick(intent) {
    navigate(intent === 'signup' ? '/inscription' : '/connexion');
  }

  function handleQuantityChange(item, quantity) {
    try {
      const updated = updateQuantity(item.dishId, item.notes, quantity);
      setFeedback(
        updated
          ? null
          : { type: 'error', message: 'Cet article n’est plus présent dans le panier.' },
      );
    } catch (error) {
      if (error instanceof DOMException) {
        setFeedback({ type: 'error', message: storageFailureMessage() });
        return;
      }
      throw error;
    }
  }

  function handleRemoveItem(item) {
    try {
      const removed = removeItem(item.dishId, item.notes);
      setFeedback(
        removed
          ? { type: 'success', message: `${item.dishName} retiré du panier.` }
          : { type: 'error', message: 'Cet article n’est plus présent dans le panier.' },
      );
      if (removed && cart.items.length === 1) {
        setRestaurantNote('');
      }
    } catch (error) {
      if (error instanceof DOMException) {
        setFeedback({ type: 'error', message: storageFailureMessage() });
        return;
      }
      throw error;
    }
  }

  function handleSaveRestaurantNote() {
    try {
      const updated = updateRestaurantNote(restaurantNote);
      setFeedback(
        updated
          ? { type: 'success', message: 'Note enregistrée pour le restaurant.' }
          : { type: 'error', message: 'Ajoutez un article avant d’enregistrer une note.' },
      );
    } catch (error) {
      if (error instanceof DOMException) {
        setFeedback({ type: 'error', message: storageFailureMessage() });
        return;
      }
      throw error;
    }
  }

  return (
    <>
      <AuthHeader onAuthClick={handleAuthClick} />
      <main className="cart-page">
        <div className="page-container cart-page__container">
          <nav aria-label="Fil d’Ariane" className="restaurant-breadcrumb">
            <a href="/restaurants">Restaurants</a>
            <span aria-hidden="true">/</span>
            <span>Mon panier</span>
          </nav>

          <div className="cart-page__heading">
            <div>
              <p className="catalog-intro__eyebrow">Votre sélection</p>
              <h1>Mon panier</h1>
              <p>
                {itemCount > 0
                  ? `Votre panier chez ${cart.restaurantName}.`
                  : 'Les plats choisis apparaîtront ici.'}
              </p>
            </div>
            {itemCount > 0 && (
              <Button href="/restaurants" variant="outline">
                Ajouter d’autres plats
              </Button>
            )}
          </div>

          {(storageError || feedback) && (
            <p
              className={`cart-feedback${feedback?.type ? ` cart-feedback--${feedback.type}` : ''}`}
              role={feedback?.type === 'error' || storageError ? 'alert' : 'status'}
            >
              {storageError || feedback?.message}
            </p>
          )}

          {cart.items.length === 0 ? (
            <section aria-labelledby="cart-empty-title" className="cart-empty">
              <span aria-hidden="true" className="cart-empty__icon">
                <Icon name="cart" size={30} />
              </span>
              <h2 id="cart-empty-title">Votre panier est vide</h2>
              <p>Parcourez les restaurants pour trouver un plat qui vous plaît.</p>
              <Button href="/restaurants">Explorer les restaurants</Button>
            </section>
          ) : (
            <div className="cart-layout">
              <section aria-labelledby="cart-items-title" className="cart-items">
                <h2 id="cart-items-title">Articles ({itemCount})</h2>
                <div className="cart-items__list">
                  {cart.items.map((item, index) => (
                    <article
                      className="cart-item"
                      key={`${item.dishId}-${index}`}
                    >
                      <div className="cart-item__details">
                        <h3>{item.dishName}</h3>
                        {item.notes && (
                          <p className="cart-item__note">
                            Préférence : {item.notes}
                          </p>
                        )}
                        <p className="cart-item__unit-price">
                          {formatXaf(item.unitPriceXaf)} l’unité
                        </p>
                      </div>
                      <div className="cart-item__actions">
                        <div
                          aria-label={`Quantité de ${item.dishName}`}
                          className="quantity-control"
                        >
                          <button
                            aria-label={`Diminuer la quantité de ${item.dishName}`}
                            disabled={item.quantity <= 1}
                            onClick={() => handleQuantityChange(item, item.quantity - 1)}
                            type="button"
                          >
                            −
                          </button>
                          <output aria-live="polite">{item.quantity}</output>
                          <button
                            aria-label={`Augmenter la quantité de ${item.dishName}`}
                            onClick={() => handleQuantityChange(item, item.quantity + 1)}
                            type="button"
                          >
                            +
                          </button>
                        </div>
                        <strong className="cart-item__line-total">
                          {formatXaf(item.unitPriceXaf * item.quantity)}
                        </strong>
                        <button
                          aria-label={`Retirer ${item.dishName} du panier`}
                          className="cart-item__remove"
                          onClick={() => handleRemoveItem(item)}
                          type="button"
                        >
                          Supprimer
                        </button>
                      </div>
                    </article>
                  ))}
                </div>

                <div className="cart-restaurant-note">
                  <label htmlFor="restaurant-note">
                    <span>Note pour le restaurant (facultatif)</span>
                    <textarea
                      id="restaurant-note"
                      maxLength={500}
                      onChange={(event) => setRestaurantNote(event.target.value)}
                      placeholder="Ex. merci de séparer les sauces"
                      value={restaurantNote}
                    />
                    <small>500 caractères maximum.</small>
                  </label>
                  <Button onClick={handleSaveRestaurantNote} variant="outline">
                    Enregistrer la note
                  </Button>
                </div>
              </section>

              <aside aria-labelledby="cart-summary-title" className="cart-summary">
                <h2 id="cart-summary-title">Récapitulatif</h2>
                <div className="cart-summary__row">
                  <span>Sous-total ({itemCount} articles)</span>
                  <strong>{formatXaf(subtotalXaf)}</strong>
                </div>
                <div className="cart-summary__row">
                  <span>Frais de livraison</span>
                  <strong>À confirmer</strong>
                </div>
                <p className="cart-summary__note">
                  Les frais dépendent de la zone de livraison et seront déterminés à l’étape
                  suivante.
                </p>
                <div className="cart-summary__total">
                  <span>Total provisoire, hors livraison</span>
                  <strong>{formatXaf(subtotalXaf)}</strong>
                </div>
                <Button className="cart-checkout-button" disabled>
                  Passer à la commande
                </Button>
                <p className="cart-summary__note">
                  La validation de commande sera activée avec l’écran Checkout.
                </p>
              </aside>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
