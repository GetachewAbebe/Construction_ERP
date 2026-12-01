import { useEffect, useRef } from 'react';

/** Closes a menu on a click outside it or on Escape. Put the returned ref on the menu's container. */
export default function useDismiss(open, close) {
    const ref = useRef(null);

    useEffect(() => {
        if (!open) return undefined;
        const onPointer = (event) => {
            if (ref.current && !ref.current.contains(event.target)) close();
        };
        const onKey = (event) => {
            if (event.key === 'Escape') close();
        };
        document.addEventListener('mousedown', onPointer);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onPointer);
            document.removeEventListener('keydown', onKey);
        };
    }, [open, close]);

    return ref;
}
