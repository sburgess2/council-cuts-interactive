import { useLayoutEffect, useState, type RefObject } from "react";

export const useDimensions = (targetRef: RefObject<HTMLElement | null>) => {
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const el = targetRef.current;
    if (!el) return;

    const update = () =>
      setDimensions({ width: el.offsetWidth, height: el.offsetHeight });

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [targetRef]);

  return dimensions;
};
