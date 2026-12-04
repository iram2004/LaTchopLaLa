import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthHeader, Footer } from './LandingPage.jsx';
import { mockRestaurants } from '../../mocks/restaurants.js';
import { Button } from '../../shared/components/Button.jsx';
import { RestaurantCard } from '../../shared/components/RestaurantCard.jsx';

function normalizeText(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function FilterSelect({ id, label, onChange, options, value }) {
  return (
    <label className="catalog-filter" htmlFor={id}>
      <span>{label}</span>
      <select id={id} onChange={onChange} value={value}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function CatalogPage() {
  const navigate = useNavigate();
  const [city, setCity] = useState('Douala');
  const [query, setQuery] = useState('');
  const [cuisine, setCuisine] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [maxDeliveryTime, setMaxDeliveryTime] = useState('');
  const [minRating, setMinRating] = useState('');
  const [sortBy, setSortBy] = useState('recommended');

  const cityRestaurants = useMemo(
    () => mockRestaurants.filter((restaurant) => restaurant.city === city),
    [city],
  );
  const cuisines = useMemo(
    () => [...new Set(cityRestaurants.map((restaurant) => restaurant.category))].sort(),
    [cityRestaurants],
  );
  const neighborhoods = useMemo(
    () =>
      [...new Set(cityRestaurants.flatMap((restaurant) => restaurant.neighborhoods))].sort(),
    [cityRestaurants],
  );

  const restaurants = useMemo(() => {
    const normalizedQuery = normalizeText(query);
    const filteredRestaurants = cityRestaurants.filter((restaurant) => {
      const searchableText = normalizeText(
        [
          restaurant.name,
          restaurant.category,
          ...restaurant.neighborhoods,
          ...restaurant.dishes,
          ...restaurant.tags,
        ].join(' '),
      );

      return (
        (!normalizedQuery || searchableText.includes(normalizedQuery)) &&
        (!cuisine || restaurant.category === cuisine) &&
        (!neighborhood || restaurant.neighborhoods.includes(neighborhood)) &&
        (!maxPrice || restaurant.priceFromXaf <= Number(maxPrice)) &&
        (!maxDeliveryTime || restaurant.etaMaxMins <= Number(maxDeliveryTime)) &&
        (!minRating || restaurant.ratingValue >= Number(minRating))
      );
    });

    return filteredRestaurants.sort((first, second) => {
      if (sortBy === 'rating') return second.ratingValue - first.ratingValue;
      if (sortBy === 'delivery-time') return first.etaMinMins - second.etaMinMins;
      if (sortBy === 'price') return first.priceFromXaf - second.priceFromXaf;
      return 0;
    });
  }, [
    cityRestaurants,
    cuisine,
    maxDeliveryTime,
    maxPrice,
    minRating,
    neighborhood,
    query,
    sortBy,
  ]);

  function resetFilters() {
    setQuery('');
    setCuisine('');
    setNeighborhood('');
    setMaxPrice('');
    setMaxDeliveryTime('');
    setMinRating('');
    setSortBy('recommended');
  }

  function handleCityChange(event) {
    selectCity(event.target.value);
  }

  function selectCity(nextCity) {
    setCity(nextCity);
    setCuisine('');
    setNeighborhood('');
  }

  function handleAuthClick(intent) {
    navigate(intent === 'signup' ? '/inscription' : '/connexion');
  }

  function handleHeaderSearch({ city: searchCity, query: searchQuery }) {
    selectCity(searchCity);
    setQuery(searchQuery);
  }

  return (
    <>
      <AuthHeader
        onAuthClick={handleAuthClick}
        onCitySelect={selectCity}
        onSearchSubmit={handleHeaderSearch}
        selectedCity={city}
      />
      <main className="catalog-page">
        <section aria-labelledby="catalog-title" className="catalog-intro">
          <div className="page-container">
            <p className="catalog-intro__eyebrow">Les bonnes adresses près de vous</p>
            <h1 id="catalog-title">Explorez les restaurants</h1>
            <p>
              Découvrez les cuisines de Douala et Yaoundé et choisissez ce qui vous fait envie.
            </p>
          </div>
        </section>

        <section aria-labelledby="catalog-results-title" className="catalog-content page-container">
          <div className="catalog-controls">
            <label className="catalog-search" htmlFor="catalog-search">
              <span>Rechercher un restaurant, un plat ou un quartier</span>
              <input
                autoComplete="off"
                id="catalog-search"
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Ex. ndolé, Akwa, grillades"
                type="search"
                value={query}
              />
            </label>

            <div aria-label="Filtres du catalogue" className="catalog-filters">
              <FilterSelect
                id="catalog-city"
                label="Ville"
                onChange={handleCityChange}
                options={[
                  { value: 'Douala', label: 'Douala' },
                  { value: 'Yaoundé', label: 'Yaoundé' },
                ]}
                value={city}
              />
              <FilterSelect
                id="catalog-cuisine"
                label="Cuisine"
                onChange={(event) => setCuisine(event.target.value)}
                options={[
                  { value: '', label: 'Toutes les cuisines' },
                  ...cuisines.map((item) => ({ value: item, label: item })),
                ]}
                value={cuisine}
              />
              <FilterSelect
                id="catalog-neighborhood"
                label="Quartier"
                onChange={(event) => setNeighborhood(event.target.value)}
                options={[
                  { value: '', label: 'Tous les quartiers' },
                  ...neighborhoods.map((item) => ({ value: item, label: item })),
                ]}
                value={neighborhood}
              />
              <FilterSelect
                id="catalog-price"
                label="Budget maximum"
                onChange={(event) => setMaxPrice(event.target.value)}
                options={[
                  { value: '', label: 'Tous les budgets' },
                  { value: '2000', label: 'Jusqu’à 2 000 FCFA' },
                  { value: '2500', label: 'Jusqu’à 2 500 FCFA' },
                  { value: '3000', label: 'Jusqu’à 3 000 FCFA' },
                  { value: '3500', label: 'Jusqu’à 3 500 FCFA' },
                ]}
                value={maxPrice}
              />
              <FilterSelect
                id="catalog-delivery-time"
                label="Délai estimé"
                onChange={(event) => setMaxDeliveryTime(event.target.value)}
                options={[
                  { value: '', label: 'Tous les délais' },
                  { value: '30', label: 'Jusqu’à 30 min' },
                  { value: '35', label: 'Jusqu’à 35 min' },
                  { value: '40', label: 'Jusqu’à 40 min' },
                ]}
                value={maxDeliveryTime}
              />
              <FilterSelect
                id="catalog-rating"
                label="Note minimale"
                onChange={(event) => setMinRating(event.target.value)}
                options={[
                  { value: '', label: 'Toutes les notes' },
                  { value: '4.5', label: '4,5 et plus' },
                  { value: '4.7', label: '4,7 et plus' },
                  { value: '4.8', label: '4,8 et plus' },
                ]}
                value={minRating}
              />
            </div>
          </div>

          <div className="catalog-results-heading">
            <div>
              <p className="catalog-results-heading__eyebrow">{city}</p>
              <h2 id="catalog-results-title">Les restaurants à découvrir</h2>
            </div>
            <label className="catalog-sort" htmlFor="catalog-sort">
              <span>Trier par</span>
              <select
                id="catalog-sort"
                onChange={(event) => setSortBy(event.target.value)}
                value={sortBy}
              >
                <option value="recommended">Recommandés</option>
                <option value="rating">Meilleure note</option>
                <option value="delivery-time">Délai le plus court</option>
                <option value="price">Prix minimum</option>
              </select>
            </label>
          </div>

          <p aria-live="polite" className="catalog-result-count">
            {restaurants.length}{' '}
            {restaurants.length === 1 ? 'restaurant trouvé' : 'restaurants trouvés'}
          </p>

          {restaurants.length > 0 ? (
            <div className="restaurant-grid">
              {restaurants.map((restaurant) => (
                <Link
                  aria-label={`Voir le menu de ${restaurant.name}`}
                  className="restaurant-card-link"
                  key={restaurant.id}
                  to={`/restaurants/${restaurant.id}`}
                >
                  <RestaurantCard restaurant={restaurant} />
                </Link>
              ))}
            </div>
          ) : (
            <div className="catalog-empty">
              <h3>Aucun restaurant ne correspond à ces critères</h3>
              <p>Essayez une autre recherche ou élargissez vos filtres.</p>
              <Button onClick={resetFilters} variant="secondary">
                Effacer les filtres
              </Button>
            </div>
          )}

          <p className="catalog-note">
            Les restaurants, plats, prix de départ et délais affichés sont des exemples de présentation.
            Les frais de livraison dépendent de la zone et ne sont pas chiffrés ici.
          </p>
        </section>
      </main>
      <Footer />
    </>
  );
}
