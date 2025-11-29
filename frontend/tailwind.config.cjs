/** @type {import('tailwindcss').Config} */
module.exports = {
    // 'purge' is legacy; 'content' is used by Tailwind v3+.
    content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}", "./public/index.html"],
    darkMode: 'class', // enable class strategy for dark mode
    theme: {
        extend: {},
    },
    plugins: [],
};
