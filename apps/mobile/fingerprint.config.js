/** @type {import('expo/fingerprint').Config} */
const config = {
  extraSources: [
    {
      type: 'file',
      filePath: 'firebase.json',
      reasons: ['react-native-firebase native config'],
    },
  ],
};

module.exports = config;
