import appConfig from "../app.json";
import googleServices from "../google-services.json";
import easConfig from "../eas.json";
import packageJson from "../package.json";
import workspacePackageJson from "../../../package.json";

// ADR-0038/0039: manual EAS Build and Submit releases and controlled EAS
// Updates, isolated per application (ADR-0085).
describe("client release configuration", () => {
  it("keeps its own store identity and ties updates to the native fingerprint", () => {
    expect(appConfig.expo.ios.bundleIdentifier).toBe("com.emmapilates.client");
    expect(appConfig.expo.android.package).toBe("com.emmapilates.client");
    // FIX-011 / MOB-072: fingerprint so an OTA cannot land on a binary missing native modules.
    expect(appConfig.expo.runtimeVersion).toEqual({ policy: "fingerprint" });
  });

  // App Store Connect asks about export compliance on every build unless the
  // binary says it uses only the system's standard HTTPS.
  it("declares that it uses no non-exempt encryption", () => {
    expect(appConfig.expo.ios.config).toEqual({ usesNonExemptEncryption: false });
  });

  // Owner approved (PR #458): the App Store listed «English» because the
  // binary declared no language; the app is in Spanish only.
  it("declares Spanish as its one language", () => {
    expect(appConfig.expo.ios.infoPlist).toMatchObject({
      CFBundleDevelopmentRegion: "es",
      CFBundleLocalizations: ["es"],
    });
  });

  it("is linked to its own EAS project in the studio's Expo organization", () => {
    expect(appConfig.expo).toMatchObject({
      owner: "emma-pilates",
      slug: "emma-pilates-client",
      extra: {
        eas: {
          projectId: expect.stringMatching(
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
          ),
        },
      },
    });
  });

  it("receives updates from its own EAS project's update URL", () => {
    const { projectId } = appConfig.expo.extra.eas;

    expect(appConfig.expo).toMatchObject({ updates: { url: `https://u.expo.dev/${projectId}` } });
    expect(packageJson.dependencies).toHaveProperty("expo-updates");
  });

  it("builds a development client, an internal staging variant, and a store production binary on separate update channels", () => {
    const { build } = easConfig;

    expect(build.development).toMatchObject({
      developmentClient: true,
      distribution: "internal",
      channel: "development",
    });
    // EXT-017: the staging variant installs beside the store app.
    expect(build.staging).toMatchObject({
      distribution: "internal",
      channel: "staging",
      environment: "preview",
      env: { APP_VARIANT: "staging" },
    });
    expect(build.production).toMatchObject({
      distribution: "store",
      channel: "production",
      autoIncrement: true,
    });
    expect(JSON.stringify(build.production)).not.toContain("localhost");
    expect(easConfig.cli.appVersionSource).toBe("remote");
  });

  it("installs development builds on the iOS Simulator with the development client", () => {
    expect(easConfig.build.development).toMatchObject({ ios: { simulator: true } });
    expect(packageJson.dependencies).toHaveProperty("expo-dev-client");
  });

  // An app built with the iOS 27 SDK launches on iOS 27 only with the UIKit
  // scene life cycle, which SDK 57 leaves off unless asked.
  it("turns on the scene life cycle that the iOS 27 SDK requires", () => {
    expect(appConfig.expo.plugins).toContainEqual([
      "expo-build-properties",
      { ios: { enableSceneSupport: true } },
    ]);
    expect(packageJson.dependencies).toHaveProperty("expo-build-properties");
  });

  it("builds every profile with the workspace's Node and pnpm versions", () => {
    const { base, development, staging, production }: Record<string, unknown> = easConfig.build;
    const pnpmVersion = workspacePackageJson.packageManager.replace("pnpm@", "");

    expect(base).toEqual({
      node: "24.13.0",
      pnpm: pnpmVersion,
      // ITMS-90725: from April 2027 App Store Connect only takes builds made with
      // the iOS 27 SDK; SDK 57 would otherwise build on an Xcode 26 image.
      ios: { image: "macos-tahoe-26.6-xcode-27.2" },
      // The backend's sharp would otherwise compile against the macOS builder's Homebrew libvips.
      env: {
        SHARP_IGNORE_GLOBAL_LIBVIPS: "1",
        // EXT-013: without the Better Stack token a build still succeeds, only
        // without source maps; Better Stack takes no dSYMs or ProGuard mappings.
        SENTRY_ALLOW_FAILURE: "true",
        // Sentry's iOS bundling phase runs react-native-xcode.sh through
        // sentry-cli, which fails its org check before starting the script;
        // SENTRY_ALLOW_FAILURE turns that into exit 0, so the app ships without
        // main.jsbundle and crashes at launch (TestFlight 1.2.1 build 1). Store
        // binaries carry no source maps; EAS Updates upload theirs.
        SENTRY_DISABLE_AUTO_UPLOAD: "true",
        SENTRY_DISABLE_XCODE_DEBUG_UPLOAD: "true",
        SENTRY_DISABLE_NATIVE_DEBUG_UPLOAD: "true",
      },
    });
    [development, staging, production].forEach((profile) => {
      expect(profile).toMatchObject({ extends: "base" });
    });
  });

  // NOT-002: remote push through expo-notifications; Android delivers it through
  // FCM, whose public client configuration is committed (it holds no secret).
  it("receives push notifications, through Firebase on Android", () => {
    expect(packageJson.dependencies).toHaveProperty("expo-notifications");
    expect(appConfig.expo.plugins).toContainEqual([
      "expo-notifications",
      // White on transparent: Android draws the full-colour icon as a grey square.
      { icon: "./assets/notification-icon.png", defaultChannel: "updates" },
    ]);
    expect(appConfig.expo.android).toMatchObject({ googleServicesFile: "./google-services.json" });
    expect(
      googleServices.client.map((client) => client.client_info.android_client_info.package_name),
    ).toContain("com.emmapilates.client");
  });

  // EXT-013 (ADR-0081): errors reach Better Stack through the Sentry SDK, and
  // release builds upload their JavaScript source maps through the plugin.
  it("reports errors and uploads source maps from release builds", () => {
    expect(packageJson.dependencies).toHaveProperty("@sentry/react-native");
    expect(appConfig.expo.plugins).toContain("@sentry/react-native/expo");
    // The plugin's Gradle step runs the app's own node_modules/@sentry/cli,
    // which pnpm links only for a direct dependency.
    expect(packageJson.devDependencies).toHaveProperty("@sentry/cli");
  });

  // MOB-064: the app only picks photos from the gallery, and the privacy policy
  // says it never uses the camera; false also blocks the picker library's own
  // manifest CAMERA and drops the iOS usage descriptions.
  it("asks for neither the camera nor the microphone", () => {
    expect(appConfig.expo.plugins).toContainEqual([
      "expo-image-picker",
      expect.objectContaining({ cameraPermission: false, microphonePermission: false }),
    ]);
  });

  // MOB-065: photos are picked through the system picker, which needs no read
  // access, so neither plugin adds NSPhotoLibraryUsageDescription; «Guardar
  // QR» keeps its add-only description.
  it("asks iOS only for add access to the photo library", () => {
    expect(appConfig.expo.plugins).toContainEqual([
      "expo-image-picker",
      { photosPermission: false, cameraPermission: false, microphonePermission: false },
    ]);
    expect(appConfig.expo.plugins).toContainEqual([
      "expo-media-library",
      {
        photosPermission: false,
        savePhotosPermission: "Permite que Emma Pilates guarde el QR del estudio en tus fotos.",
        granularPermissions: [],
      },
    ]);
  });

  it("submits only the production profile", () => {
    expect(Object.keys(easConfig.submit)).toEqual(["production"]);
  });

  // Expo's template asks to draw over other apps; neither app needs it, and
  // Play lists it to reviewers as a special permission.
  it("never asks to draw over other apps", () => {
    expect(appConfig.expo.android.blockedPermissions).toContain(
      "android.permission.SYSTEM_ALERT_WINDOW",
    );
  });

  // Follow-up 289 (owner, 2026-11-24): tablets get their own layout in both
  // orientations; phones stay upright. Android tablets are unlocked at launch
  // (`unlockTabletOrientation`), since the manifest's lock covers every size.
  it("runs on iPad as a tablet app in every orientation, phones upright", () => {
    expect(appConfig.expo.ios.supportsTablet).toBe(true);
    expect(appConfig.expo.orientation).toBe("portrait");
    expect(appConfig.expo.ios.infoPlist["UISupportedInterfaceOrientations~ipad"]).toEqual([
      "UIInterfaceOrientationPortrait",
      "UIInterfaceOrientationPortraitUpsideDown",
      "UIInterfaceOrientationLandscapeLeft",
      "UIInterfaceOrientationLandscapeRight",
    ]);
    expect(packageJson.dependencies).toHaveProperty("expo-screen-orientation");
  });
});
