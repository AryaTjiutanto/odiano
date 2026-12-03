import { useEffect, useRef } from "react";

const useDebounceCallback = <T> (value : T, callback : (data : T) => void | Promise<void>, delay : number) => {
    const callbackRef = useRef(callback);

    useEffect(() => {
        callbackRef.current = callback;
    }, [callback])

    useEffect(() => {
        const timeout = setTimeout(() => {
            callbackRef.current(value);
        }, delay)

        return () => {
            clearTimeout(timeout);
        }
    }, [value, delay]);
}

export default useDebounceCallback;