import BackButton from "./Buttons/BackButton";
import ForwardButton from "./Buttons/ForwardButton";
import type { Item } from "./common.interfaces";

interface SimpleCard {
    className: string;
    onBack(): void;
    onForward(): void;
    item: Item | undefined;
}

function SimpleCard({ className: customClass, onBack, onForward, item }: SimpleCard) {
    return (
        <figure
            className={
                "flex justify-between items-center relative shadow rounded-xl p-2 md:p-4 lg:p-8 h-full mx-3 md:mx-0 " +
                customClass
            }
        >
            <BackButton handleClick={onBack} />
            <div className="">
                {item?.id}
            </div>
            <ForwardButton handleClick={onForward} />
        </figure>
    );
}

export default SimpleCard;
