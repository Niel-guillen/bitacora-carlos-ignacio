#!/bin/bash
# Compila los estilos de Tailwind usados en index.html a app.css (minificado)
cd "$(dirname "$0")/.."
printf '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n' > /tmp/sproutly-in.css
npx --yes tailwindcss@3.4.19 -c tailwind.config.js -i /tmp/sproutly-in.css -o app.css --minify 2>&1 | tail -1
