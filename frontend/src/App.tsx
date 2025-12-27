import { useEffect, useState } from "react";
import SimpleCard from "./SimpleCard";
import type { Item } from "./common.interfaces";
import SkeletonCard from "./SkeletonCard";
import Toast from "./Toast";

const Direction = {
    BACK: -1,
    FORWARD: 1,
} as const;

type Direction = (typeof Direction)[keyof typeof Direction];

type AllItems = [Item[], Item[], Item[]];

function App() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [items, setItems] = useState<AllItems | null>(null);

    const [selectedIndices, setSelectedIndices] = useState<
        [number, number, number]
    >([0, 0, 0]);

    useEffect(() => {
        const fetchItems = async () => {
            setLoading(true);
            setError(null);
            try {
                const res = await fetch("/api/items");
                if (!res.ok) {
                    // non-2xx HTTP status
                    throw new Error(`Request failed with status ${res.status}`);
                }
                const data = await res.json();
                setItems(data);
            } catch (err: any) {
                console.error("Failed to fetch /api/items:", err);
                setError(err?.message || "Unknown error");
            } finally {
                setLoading(false);
            }
        };

        fetchItems();
    }, []);

    useEffect(() => {
        const test = async () => {
            const response = await fetch("/api/photo");

            if (!response.ok) {
                setError("Network response was not ok");
            }

            // const blob = await response.blob();
        };
        test();
    }, []);

    const onClick = (cardIdx: number, direction: Direction) => {
        if (items) {
            const len = items[cardIdx].length;
            const target = (selectedIndices[cardIdx] + direction + len) % len;
            const newIndices: [number, number, number] = [...selectedIndices];
            newIndices[cardIdx] = target;
            setSelectedIndices(newIndices);
        }
    };

    return (
        <div className="w-full max-w-2xl mx-auto flex flex-col h-full pb-8">
            <div className="sticky top-0 z-40 mb-5">
                {/* TODO: Logo here */}
                <h1 className="text-4xl dark:text-white">w2w</h1>
            </div>
            <div className="h-2/5 relative">
                {/* <AnimatedCard className="rotate-2 bg-linear-to-br from-fuchsia-500 to-purple-600 dark:from-fuchsia-700 dark:to-purple-800" bgRotate="rotate-4"/> */}
                {loading ? (
                    <SkeletonCard />
                ) : (
                    <SimpleCard
                        className="bg-linear-to-br from-cyan-500 to-blue-300 dark:from-cyan-800 dark:to-blue-600"
                        onBack={() => onClick(0, Direction.BACK)}
                        onForward={() => onClick(0, Direction.FORWARD)}
                        item={items?.[0]?.[selectedIndices[0]]}
                    />
                )}
            </div>
            <div className="h-2/5 relative my-2">
                {/* <AnimatedCard className="-rotate-3 bg-linear-to-tl from-cyan-500 to-blue-300 dark:from-cyan-800 dark:to-blue-600" bgRotate="-rotate-1"/> */}
                {loading ? (
                    <SkeletonCard />
                ) : (
                    <SimpleCard
                        className="bg-linear-to-tl from-fuchsia-500 to-purple-600 dark:from-fuchsia-700 dark:to-purple-800"
                        onBack={() => onClick(1, Direction.BACK)}
                        onForward={() => onClick(1, Direction.FORWARD)}
                        item={items?.[1]?.[selectedIndices[1]]}
                    />
                )}
            </div>
            <div className="h-1/5 relative">
                {/* <AnimatedCard className="rotate-1 bg-linear-to-br from-blue-200 to-indigo-500 dark:from-blue-500 dark:to-indigo-800" bgRotate="rotate-3"/> */}
                {loading ? (
                    <SkeletonCard />
                ) : (
                    <SimpleCard
                        className="bg-linear-to-br from-blue-200 to-indigo-500 dark:from-blue-500 dark:to-indigo-800"
                        onBack={() => onClick(2, Direction.BACK)}
                        onForward={() => onClick(2, Direction.FORWARD)}
                        item={items?.[2]?.[selectedIndices[2]]}
                    />
                )}
            </div>
            {error && (
                <div className="absolute top-20 right-20">
                    <Toast message={error} onClose={() => setError(null)} />
                </div>
            )}
        </div>
    );
}

export default App;
