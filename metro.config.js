// Expo's default Metro config plus Sentry's serializer, which adds Debug IDs so release crash
// reports map back to the source.
const { getSentryExpoConfig } = require('@sentry/react-native/metro');

module.exports = getSentryExpoConfig(__dirname);
