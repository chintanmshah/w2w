import BaseIconButton from "./BaseIconButton";

interface BackButtonProps {
    handleClick(): void;
}

function BackButton({ handleClick }: BackButtonProps) {
    return (
        <BaseIconButton handleClick={handleClick}>
            <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="w-8 h-8"
            >
                <path d="M17.77 3.77 16 2 6 12l10 10 1.77-1.77L9.54 12z"></path>
            </svg>
        </BaseIconButton>
    );
}

export default BackButton;
