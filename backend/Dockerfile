# Playwright + Chromium requiere Debian/Ubuntu
FROM mcr.microsoft.com/playwright:v1.44.0-jammy

WORKDIR /app

COPY package*.json ./
RUN npm install

# Instalar browsers de Playwright
RUN npx playwright install chromium --with-deps

COPY . .
RUN npm run build

EXPOSE 3001
CMD ["node", "dist/main"]
