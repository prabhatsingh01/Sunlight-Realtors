import { useEffect, useState } from 'react';
import { api } from './api';
import { isEmbeddable } from './map';

// Where a pasted Google share link points: undefined while looking it up, null when unknown.
export const useLinkLocation = (url, skip = false) => {
  const wanted = !skip && url && !isEmbeddable(url) ? url : '';
  const [found, setFound] = useState({ url: '', location: null });

  useEffect(() => {
    if (!wanted) return undefined;
    let active = true;
    api
      .get('/maps/resolve', { params: { url: wanted } })
      .then((res) => res.data.location)
      .catch(() => null)
      .then((location) => active && setFound({ url: wanted, location }));
    return () => {
      active = false;
    };
  }, [wanted]);

  if (!wanted) return null;
  return found.url === wanted ? found.location : undefined;
};
