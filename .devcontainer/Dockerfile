FROM mcr.microsoft.com/devcontainers/base:jammy

COPY .hugo-version /tmp/.hugo-version

RUN set -eux; \
    HUGO_VERSION="$(tr -d '[:space:]' < /tmp/.hugo-version)"; \
    ARCH="$(dpkg --print-architecture)"; \
    curl -fsSL "https://github.com/gohugoio/hugo/releases/download/v${HUGO_VERSION}/hugo_extended_${HUGO_VERSION}_linux-${ARCH}.tar.gz" \
        | tar -xz -C /usr/local/bin hugo; \
    rm -f /tmp/.hugo-version; \
    hugo version
