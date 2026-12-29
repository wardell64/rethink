# Upstream's Dockerfile, except that the source is fetched from the fork at a pinned commit.
# To update: change REVISION here and bump version in config.yaml.
FROM alpine:3.24 AS build
WORKDIR /app
RUN apk add --no-cache nodejs npm git
ARG REVISION=1d71ea8308ea5dcc32ec1861f8034dcb6d831b4e
RUN git init -q . \
    && git fetch -q --depth 1 https://github.com/wardell64/rethink.git $REVISION \
    && git checkout -q FETCH_HEAD
RUN npm ci --ignore-scripts
RUN GIT_REVISION=$REVISION npm run build && npm prune --omit=dev --ignore-scripts

FROM alpine:3.24
ARG BUILD_VERSION
ARG BUILD_ARCH
LABEL io.hass.version="$BUILD_VERSION" io.hass.type="app" io.hass.arch="$BUILD_ARCH"
WORKDIR /app
RUN apk add --no-cache nodejs ca-certificates
COPY --from=build /app/package.json /app/package-lock.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
RUN mkdir -p /app/data
EXPOSE 443 8883 46030 47878 44401
CMD ["node", "dist/rethink-cloud.js"]
