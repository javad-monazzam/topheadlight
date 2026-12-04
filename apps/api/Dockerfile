FROM node:24-slim AS build
WORKDIR /app
COPY package.json ./
COPY packages/db/package.json packages/db/
COPY apps/api/package.json apps/api/
RUN npm install --workspaces --include-workspace-root
COPY packages/db packages/db
COPY apps/api apps/api
RUN npm run build --workspace=packages/db && npm run build --workspace=apps/api

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules node_modules
COPY --from=build /app/packages/db/dist packages/db/dist
COPY --from=build /app/packages/db/package.json packages/db/
COPY --from=build /app/apps/api/dist apps/api/dist
EXPOSE 4000
CMD ["node", "apps/api/dist/main.js"]
