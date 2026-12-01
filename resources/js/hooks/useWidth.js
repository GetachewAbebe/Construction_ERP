import { useLayoutEffect, useState } from 'react';

/** The width of an element in pixels, so a chart is drawn at its real size and its text stays readable. */
export default function useWidth(initial) {
    const [element, setElement] = useState(null);
    const [width, setWidth] = useState(initial);

    useLayoutEffect(() => {
        if (!element) return undefined;
        const measure = () => setWidth(Math.max(240, Math.floor(element.getBoundingClientRect().width)));
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => observer.disconnect();
    }, [element]);

    return [setElement, width];
}
