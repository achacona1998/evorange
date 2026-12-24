const { withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

/**
 * Config plugin to update the Gradle wrapper version to a safe version.
 * This fixes the GHSA-586q-8676-p43g security advisory blocker.
 */
module.exports = function withUpdateGradleWrapper(config, { version = '8.14.9' } = {}) {
  return withDangerousMod(config, [
    'android',
    async (config) => {
      const gradleWrapperPropertiesPath = path.join(
        config.modRequest.platformProjectRoot,
        'gradle',
        'wrapper',
        'gradle-wrapper.properties'
      );

      if (fs.existsSync(gradleWrapperPropertiesPath)) {
        let content = fs.readFileSync(gradleWrapperPropertiesPath, 'utf8');
        content = content.replace(
          /distributionUrl=https\\:\/\/services\.gradle\.org\/distributions\/gradle-.*-all\.zip/,
          `distributionUrl=https\\://services.gradle.org/distributions/gradle-${version}-all.zip`
        );
        fs.writeFileSync(gradleWrapperPropertiesPath, content);
      }
      return config;
    },
  ]);
};
