FROM node:24-slim

WORKDIR /app
COPY package.json ./
COPY src ./src
COPY public ./public

ENV PORT=3456
ENV DATA_DIR=/var/data/db
ENV UPLOADS_DIR=/var/data/uploads

RUN mkdir -p /var/data/db /var/data/uploads
EXPOSE 3456

CMD ["node", "src/server.mjs"]
