
import { useEffect, useState } from "react";

const listeners = new Map();

function notifyListeners(storageKey, records) {
    const keyListeners = listeners.get(storageKey);

    if (keyListeners) {
        keyListeners.forEach(listener => listener(records));
    }

    window.dispatchEvent(
        new CustomEvent("cfl-storage-update", {
            detail: { storageKey, records }
        })
    );
}

function useLocalRecords(storageKey) {
    const [records, setRecords] = useState(() => {
        try {
            return JSON.parse(
                localStorage.getItem(storageKey) || "[]"
            );
        } catch {
            return [];
        }
    });

    useEffect(() => {
        if (!listeners.has(storageKey)) {
            listeners.set(storageKey, new Set());
        }

        const keyListeners = listeners.get(storageKey);

        const updateRecords = (newRecords) => {
            setRecords(newRecords);
        };

        keyListeners.add(updateRecords);

        const handleStorageUpdate = (event) => {
            if (event.key === storageKey && event.newValue !== null) {
                try {
                    setRecords(JSON.parse(event.newValue));
                } catch {
                    setRecords([]);
                }
            }

            if (event.key === storageKey && event.newValue === null) {
                setRecords([]);
            }
        };

        const handleCustomUpdate = (event) => {
            if (event.detail?.storageKey === storageKey) {
                setRecords(event.detail.records);
            }
        };

        window.addEventListener("storage", handleStorageUpdate);
        window.addEventListener(
            "cfl-storage-update",
            handleCustomUpdate
        );

        return () => {
            keyListeners.delete(updateRecords);

            if (keyListeners.size === 0) {
                listeners.delete(storageKey);
            }

            window.removeEventListener("storage", handleStorageUpdate);
            window.removeEventListener(
                "cfl-storage-update",
                handleCustomUpdate
            );
        };
    }, [storageKey]);

    const updateRecords = (value) => {
        setRecords(previous => {
            const newRecords =
                typeof value === "function"
                    ? value(previous)
                    : value;

            localStorage.setItem(
                storageKey,
                JSON.stringify(newRecords)
            );

            notifyListeners(storageKey, newRecords);

            return newRecords;
        });
    };

    return [records, updateRecords];
}

export default useLocalRecords;
