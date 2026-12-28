FROM mcr.microsoft.com/devcontainers/base:jammy

COPY .zola-version /tmp/.zola-version

RUN set -eux; \
    ZOLA_VERSION="$(tr -d '[:space:]' < /tmp/.zola-version)"; \
    ARCH="$(dpkg --print-architecture)"; \
    case "$ARCH" in \
      amd64) TARGET="x86_64-unknown-linux-gnu" ;; \
      arm64) TARGET="aarch64-unknown-linux-gnu" ;; \
      *) echo "Unsupported arch: $ARCH" >&2; exit 1 ;; \
    esac; \
    curl -fsSL "https://github.com/getzola/zola/releases/download/v${ZOLA_VERSION}/zola-v${ZOLA_VERSION}-${TARGET}.tar.gz" \
        | tar -xz -C /usr/local/bin zola; \
    rm -f /tmp/.zola-version; \
    zola --version
