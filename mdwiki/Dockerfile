FROM node:22-alpine
WORKDIR /app
COPY server.js ./
# Every folder that server.js needs at runtime must be copied here (lib/ holds the ZIP writer, themes/ the bundled themes).
COPY lib ./lib
COPY public ./public
# Themes shipped with the app (copied into data/themes/ on the first start)
COPY themes ./themes
ENV NODE_ENV=production DATA_DIR=/data PORT=3000
# Runs as the unprivileged user "node". The data folder must be writable by UID 1000.
USER node
EXPOSE 3000
CMD ["node", "server.js"]
