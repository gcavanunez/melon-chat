/** @type {import("prettier").Config} */
const config = {
	plugins: ["prettier-plugin-tailwindcss"],
	tailwindStylesheet: "./apps/web/app/assets/css/main.css",
	useTabs: true,
	tabWidth: 4,
};

export default config;
