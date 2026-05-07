import React, { useEffect, useState } from 'react';
import { LifeTheaterApp } from './LifeTheaterApp';
import { LifeTheaterRoute, getRouteFromHash, normalizeRoute, setRouteHash } from './routes';

export const LifeTheaterRouter: React.FC = () => {
  const [route, setRoute] = useState<LifeTheaterRoute>(() => getRouteFromHash());

  useEffect(() => {
    const handleHashChange = () => {
      setRoute(normalizeRoute(window.location.hash));
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleRouteChange = (nextRoute: LifeTheaterRoute) => {
    setRoute(nextRoute);
    setRouteHash(nextRoute);
  };

  return <LifeTheaterApp route={route} onRouteChange={handleRouteChange} />;
};
