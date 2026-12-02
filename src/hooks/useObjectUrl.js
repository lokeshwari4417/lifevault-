import { useEffect, useState } from 'react';

/**
 * Safely creates an object URL from a Blob/File and always revokes it on change/unmount
 * to prevent memory leaks.
 */
export function useObjectUrl(blob) {
  const [urlEntry, setUrlEntry] = useState({ blob: null, url: null });

  useEffect(() => {
    if (!(blob instanceof Blob)) {
      return undefined;
    }
    const createdUrl = URL.createObjectURL(blob);
    setUrlEntry({ blob, url: createdUrl });

    return () => {
      URL.revokeObjectURL(createdUrl);
    };
  }, [blob]);

  return blob instanceof Blob && urlEntry.blob === blob ? urlEntry.url : null;
}
