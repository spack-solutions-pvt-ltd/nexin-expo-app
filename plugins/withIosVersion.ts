// Info.plist reads the version from Xcode's build settings, so Xcode shows the brand.config.ts value.
import { withInfoPlist, withXcodeProject, type ConfigPlugin } from 'expo/config-plugins';
import type { XcodeProject } from 'expo/config-plugins';

type BuildConfiguration = { buildSettings?: Record<string, unknown> };

export function setVersionSettings(
  project: XcodeProject,
  version: string,
  buildNumber: string,
): XcodeProject {
  const configurations: Record<string, BuildConfiguration | string> =
    project.pbxXCBuildConfigurationSection();

  for (const configuration of Object.values(configurations)) {
    // Only the app target's configurations name an Info.plist; comment entries are strings.
    if (typeof configuration === 'string' || !configuration.buildSettings?.INFOPLIST_FILE) continue;
    configuration.buildSettings.MARKETING_VERSION = version;
    configuration.buildSettings.CURRENT_PROJECT_VERSION = buildNumber;
  }
  return project;
}

const withIosVersion: ConfigPlugin = config => {
  const version = config.ios?.version ?? config.version;
  const buildNumber = config.ios?.buildNumber;
  if (!version || !buildNumber) return config;

  const withPlist = withInfoPlist(config, mod => {
    mod.modResults.CFBundleShortVersionString = '$(MARKETING_VERSION)';
    mod.modResults.CFBundleVersion = '$(CURRENT_PROJECT_VERSION)';
    return mod;
  });
  return withXcodeProject(withPlist, mod => {
    mod.modResults = setVersionSettings(mod.modResults, version, buildNumber);
    return mod;
  });
};

export default withIosVersion;
