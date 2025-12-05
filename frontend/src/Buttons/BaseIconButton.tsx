interface BaseIconButtonProps {
    children: React.ReactNode;
    handleClick(): void;
}

function BaseIconButton({ children, handleClick }: BaseIconButtonProps) {
    return (
        <button
            className="rounded-md border border-transparent transition-all text-blue-50 dark:text-slate-800 hover:bg-slate-50/5 focus:bg-slate-50/5 active:bg-slate-50/20 disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none"
            type="button"
            onClick={handleClick}
        >
            {children}
        </button>
    );
}

export default BaseIconButton;
