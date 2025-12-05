import BackButton from "./Buttons/BackButton";
import ForwardButton from "./Buttons/ForwardButton";

interface SimpleCard {
    className: string;
}

function SimpleCard({ className: customClass }: SimpleCard) {
    return (
        <figure
            className={
                "flex justify-between relative shadow rounded-xl p-2 md:p-4 lg:p-8 h-full mx-3 md:mx-0 " +
                customClass
            }
        >
            <BackButton />
            <ForwardButton />
        </figure>
    );
}

export default SimpleCard;
