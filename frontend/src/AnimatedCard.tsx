import { useState } from "react";

interface AnimatedCard {
    className: string;
    bgRotate: string;
}

function AnimatedCard({ className: customClass, bgRotate }: AnimatedCard) {
    const [touchStart, setTouchStart] = useState<number | null>(null);
    const [touchEnd, setTouchEnd] = useState<number | null>(null);
    const [mouseStart, setMouseStart] = useState<number | null>(null);
    const [mouseEnd, setMouseEnd] = useState<number | null>(null);
    const [dragOffset, setDragOffset] = useState(0);

    // the required distance between touchStart and touchEnd to be detected as a swipe
    const minSwipeDistance = 50;

    const onTouchStart = (e: React.TouchEvent<HTMLElement>) => {
        setTouchEnd(null); // otherwise the swipe is fired even with usual touch events
        setTouchStart(e.targetTouches[0].clientX);
    };

    const onTouchMove = (e: React.TouchEvent<HTMLElement>) => {
        const currentPosition = e.targetTouches[0].clientX;
        setTouchEnd(currentPosition);
        if (touchStart !== null) {
            setDragOffset(currentPosition - touchStart);
        }
    };

    const onTouchEnd = () => {
        if (!touchStart || !touchEnd) return;
        const distance = touchStart - touchEnd;
        const isLeftSwipe = distance > minSwipeDistance;
        const isRightSwipe = distance < -minSwipeDistance;
        if (isLeftSwipe || isRightSwipe)
            console.log("swipe", isLeftSwipe ? "left" : "right");
        // add your conditional logic here
        setDragOffset(0);
    };

    const onMouseDown = (e: React.MouseEvent<HTMLElement>) => {
        setMouseEnd(null);
        setMouseStart(e.clientX);
    };

    const onMouseMove = (e: React.MouseEvent<HTMLElement>) => {
        if (mouseStart !== null) {
            const currentPosition = e.clientX;
            setMouseEnd(currentPosition);
            setDragOffset(currentPosition - mouseStart);
        }
    };

    const onMouseUp = () => {
        if (!mouseStart || !mouseEnd) return;
        const distance = mouseStart - mouseEnd;
        const isLeftSwipe = distance > minSwipeDistance;
        const isRightSwipe = distance < -minSwipeDistance;
        if (isLeftSwipe || isRightSwipe)
            console.log("swipe", isLeftSwipe ? "left" : "right");
        // add your conditional logic here
        setMouseStart(null);
        setMouseEnd(null);
        setDragOffset(0);
    };

    return (
        <>
            <figure
                className={
                    "cursor-grab active:cursor-grabbing relative z-10 shadow rounded-xl p-2 md:p-4 lg:p-8 h-full mx-3 md:mx-0 transition-transform " +
                    customClass
                }
                style={{
                    transform: `translateX(${dragOffset}px)`,
                    touchAction: "none",
                }}
                onTouchStart={onTouchStart}
                onTouchMove={onTouchMove}
                onTouchEnd={onTouchEnd}
                onMouseDown={onMouseDown}
                onMouseMove={onMouseMove}
                onMouseUp={onMouseUp}
            >
                <p className="text-right text-gray-200 italic">
                    Last used: X days ago
                </p>
            </figure>
            <figure
                className={
                    "rounded-xl w-full absolute inset-0 bg-gray-200 dark:bg-gray-700 -z-10 " +
                    bgRotate
                }
            ></figure>
        </>
    );
}

export default AnimatedCard;
