import { useCallback, useState } from 'react';

// An image that holds a skeleton until it has loaded, then fades in over it.
// The skeleton fills the image's parent, so the parent must be positioned
// (relative) and sized (an aspect ratio or fixed height). A cached image is
// complete before React attaches onLoad, so the ref checks for that too.
// If the image fails, the skeleton stays: a quiet block, not a broken icon.
export default function LoadImg({ className = '', skeletonClassName = '', onLoad, ...img }) {
  const [loaded, setLoaded] = useState(false);
  const ref = useCallback((el) => {
    if (el?.complete && el.naturalWidth > 0) setLoaded(true);
  }, []);

  return (
    <>
      {!loaded && <span className={`skeleton absolute inset-0 ${skeletonClassName}`} aria-hidden="true" />}
      <img
        ref={ref}
        {...img}
        onLoad={(e) => {
          setLoaded(true);
          onLoad?.(e);
        }}
        className={`${className} transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </>
  );
}
