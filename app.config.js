// Adds the Firebase config for phone-app notifications when google-services.json is present
// (download it from the Firebase console: Project settings > Your apps > Android app
// com.cleani.city.mobile). Without it the app still builds and runs; notifications stay off.
const fs = require('fs');
const path = require('path');

module.exports = ({ config }) => {
  const file = './google-services.json';
  if (!fs.existsSync(path.join(__dirname, file))) return config;
  return { ...config, android: { ...config.android, googleServicesFile: file } };
};
