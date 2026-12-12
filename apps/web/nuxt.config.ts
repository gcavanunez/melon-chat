// https://nuxt.com/docs/api/configuration/nuxt-config
import tailwindcss from "@tailwindcss/vite";

export default defineNuxtConfig({
	compatibilityDate: "2026-10-01",
	modules: [
		"@nuxt/eslint",
		"@nuxtjs/color-mode",
		"@vueuse/nuxt",
		"reka-ui/nuxt",
	],
	css: ["~/assets/css/main.css"],
	colorMode: {
		preference: "dark",
		classSuffix: "",
	},
	experimental: {
		typedPages: true,
	},
	runtimeConfig: {
		public: {
			// Host of the PartyServer worker (apps/party)
			party: process.env.NUXT_PUBLIC_PARTY || "localhost:1999",
		},
	},
	nitro: {
		preset: "cloudflare_module",
		cloudflare: {
			deployConfig: true,
			nodeCompat: true,
		},
	},
	vite: {
		plugins: [tailwindcss()],
		optimizeDeps: {
			include: [
				"@faker-js/faker",
				"date-fns",
				"nanoid",
				"partysocket",
				"@melon-chat/party > zod",
			],
		},
	},
	devtools: {
		enabled: false,
	},
});
