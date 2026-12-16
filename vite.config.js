import { defineConfig } from "vite";

export default defineConfig({
	esbuild: { jsx: "automatic" },
	server: {
		proxy: {
			"/students":
				process.env.API_PROXY_TARGET || "http://localhost:3000",
			"/events": process.env.API_PROXY_TARGET || "http://localhost:3000",
		},
	},
});
