// With no cache, boot waits this long for /client/info.
export const CLIENT_CONFIG_BOOT_TIMEOUT_MS = 8_000;

// Bump when ClientConfig changes shape so old cached copies are ignored.
export const CLIENT_CONFIG_CACHE_VERSION = 2;
