FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 DATA_DIR=/data PORT=3000
RUN mkdir -p /data && chown node:node /data
COPY --chown=node:node server.mjs ./
COPY --chown=node:node src/plan.mjs ./src/plan.mjs
COPY --chown=node:node dist/ ./dist/
USER node
VOLUME ["/data"]
EXPOSE 3000
CMD ["node", "server.mjs"]
