import SimpleCard from "./SimpleCard";

enum Direction {
    BACK = -1,
    FORWARD = 1,
}

function App() {
    const onClick = (cardIdx: number, direction: Direction) => {
        console.log({ cardIdx, direction });
    };

    return (
        <div className="w-full max-w-2xl mx-auto flex flex-col h-full pb-8">
            <div className="sticky top-0 z-40 mb-5">
                {/* TODO: Logo here */}
                <h1 className="text-4xl dark:text-white">w2w</h1>
            </div>
            <div className="h-2/5 relative">
                {/* <AnimatedCard className="rotate-2 bg-linear-to-br from-fuchsia-500 to-purple-600 dark:from-fuchsia-700 dark:to-purple-800" bgRotate="rotate-4"/> */}
                <SimpleCard
                    className="bg-linear-to-br from-cyan-500 to-blue-300 dark:from-cyan-800 dark:to-blue-600"
                    onBack={() => onClick(0, Direction.BACK)}
                    onForward={() => onClick(0, Direction.FORWARD)}
                />
            </div>
            <div className="h-2/5 relative my-2">
                {/* <AnimatedCard className="-rotate-3 bg-linear-to-tl from-cyan-500 to-blue-300 dark:from-cyan-800 dark:to-blue-600" bgRotate="-rotate-1"/> */}
                <SimpleCard
                    className="bg-linear-to-tl from-fuchsia-500 to-purple-600 dark:from-fuchsia-700 dark:to-purple-800"
                    onBack={() => onClick(1, Direction.BACK)}
                    onForward={() => onClick(1, Direction.FORWARD)}
                />
            </div>
            <div className="h-1/5 relative">
                {/* <AnimatedCard className="rotate-1 bg-linear-to-br from-blue-200 to-indigo-500 dark:from-blue-500 dark:to-indigo-800" bgRotate="rotate-3"/> */}
                <SimpleCard
                    className="bg-linear-to-br from-blue-200 to-indigo-500 dark:from-blue-500 dark:to-indigo-800"
                    onBack={() => onClick(2, Direction.BACK)}
                    onForward={() => onClick(2, Direction.FORWARD)}
                />
            </div>
        </div>
    );
}

export default App;
