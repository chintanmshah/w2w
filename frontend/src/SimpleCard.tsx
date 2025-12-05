import BackButton from "./Buttons/BackButton";
import ForwardButton from "./Buttons/ForwardButton";

interface SimpleCard {
    className: string;
    onBack(): void;
    onForward(): void;
}

function SimpleCard({ className: customClass, onBack, onForward }: SimpleCard) {
    return (
        <figure
            className={
                "flex justify-between relative shadow rounded-xl p-2 md:p-4 lg:p-8 h-full mx-3 md:mx-0 " +
                customClass
            }
        >
            <BackButton handleClick={onBack} />
            <ForwardButton handleClick={onForward} />
        </figure>
    );
}

export default SimpleCard;
