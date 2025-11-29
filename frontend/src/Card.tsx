interface Card {
    className: string;
}

function Card({ className: customClass }: Card) {
    return (
        <figure className={"shadow rounded-xl p-2 md:p-4 lg:p-8 h-full mx-3 md:mx-0 " + customClass}>
            <p className="text-right text-gray-200 italic">Last used: X days ago</p>
        </figure>
    );
}

export default Card;
