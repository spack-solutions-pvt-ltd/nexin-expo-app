import { useState } from 'react';

// Failed photos drop out; with none left the hero shows the brand illustration.
export const useHeroImages = (urls: string[]) => {
  const [failed, setFailed] = useState<string[]>([]);
  const [page, setPage] = useState(0);

  const images = urls.filter(url => !failed.includes(url));

  const onError = (url: string) => {
    setFailed(current => (current.includes(url) ? current : [...current, url]));
  };

  return {
    images,
    page: Math.min(page, Math.max(images.length - 1, 0)),
    setPage,
    onError,
  };
};
