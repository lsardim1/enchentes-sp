import type { NextConfig } from "next";

// Em dev, o Next recusa o HMR (e a hidratação fica parada em "Carregando…") quando o navegador acessa por um host
// diferente de localhost. Libera o túnel local do VS Code e a URL exata deste Codespace, sem curinga de terceiros.
const codespace = process.env.CODESPACE_NAME;
const dominio = process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN ?? "app.github.dev";
const porta = process.env.PORT ?? "3000";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1", ...(codespace ? [`${codespace}-${porta}.${dominio}`] : [])],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
