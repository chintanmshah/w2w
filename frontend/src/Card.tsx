interface Card {
    className: string;
    bgRotate: string;
}

function Card({ className: customClass, bgRotate }: Card) {
    return (
        <>
            <figure
                className={
                    "relative z-10 shadow rounded-xl p-2 md:p-4 lg:p-8 h-full mx-3 md:mx-0 " +
                    customClass
                }
            >
                <p className="text-right text-gray-200 italic">
                    Last used: X days ago
                </p>
            </figure>
            <figure
                className={
                    "rounded-xl w-full absolute inset-0 bg-gray-100 dark:bg-gray-600 -z-10 " +
                    bgRotate
                }
            ></figure>
        </>
    );
}

export default Card;
