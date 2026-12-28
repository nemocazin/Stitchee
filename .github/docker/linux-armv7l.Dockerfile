# 32-bit ARM environment used to launch the armv7l build in CI.
FROM debian:trixie-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        libasound2t64 \
        libgbm1 \
        libgtk-3-0t64 \
        libnss3 \
        libxss1 \
        libxtst6 \
        xauth \
        xvfb \
    && rm -rf /var/lib/apt/lists/*
