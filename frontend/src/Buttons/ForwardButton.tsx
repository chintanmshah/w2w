import BaseIconButton from "./BaseIconButton";

interface ForwardButtonProps {
    handleClick(): void;
}

function ForwardButton({ handleClick }: ForwardButtonProps) {
    return (
        <BaseIconButton handleClick={handleClick}>
            <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="w-8 h-8"
            >
                <path d="M6.23 20.23 8 22l10-10L8 2 6.23 3.77 14.46 12z"></path>
            </svg>
        </BaseIconButton>
    );
}

export default ForwardButton;
