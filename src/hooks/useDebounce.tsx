import { useEffect, useState } from "react";

export default function useDebounce(value: string, delay: number = 500) {
    const [debounceValue, setDebounceValue] = useState(value)

    useEffect(() => {
        // Timer for debouncing
        const t = setTimeout(() => {
            setDebounceValue(value)
        }, delay)

        // Cleanup function for the timer
        return () => {
            clearTimeout(t)
        }
    }, [value, delay])

    return debounceValue
}