import { useEffect } from 'react';

export const useDocumentTitle = (title, description) => {
  useEffect(() => {
    const fullTitle = title ? `${title} | NeuroML Studio` : 'NeuroML Studio – AI/ML Model Training Platform';
    document.title = fullTitle;

    if (description) {
      let meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'description';
        document.head.appendChild(meta);
      }
      meta.content = description;
    }
  }, [title, description]);
};

export default useDocumentTitle;
