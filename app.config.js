module.exports = ({ config }) => {
  const isDiagnostic = process.env.APP_VARIANT === "diagnostic";

  return {
    ...config,
    name: isDiagnostic ? "EvoRange (Diag)" : "EvoRange",
    slug: "evorange",

    android: {
      ...config.android,
      package: "com.achadev.evorange",
    },

    plugins: [
      ...(config.plugins || []).filter(
        (p) =>
          p !== "expo-build-properties" &&
          !(Array.isArray(p) && p[0] === "expo-build-properties") &&
          p !== "@maplibre/maplibre-react-native" &&
          p !== "./plugins/with-immersive-navigation",
      ),

      "@maplibre/maplibre-react-native",

      "./src/plugins/with-immersive-navigation",

      [
        "expo-build-properties",
        {
          android: {
            buildArchs: ["armeabi-v7a", "arm64-v8a"],
            kotlinVersion: "1.9.24",

            extraProguardRules:
              "-keep class androidx.work.impl.WorkDatabase_Impl { *; }\n" +
              "-keep class androidx.work.impl.WorkDatabase { *; }\n" +
              "-keep class androidx.work.** { *; }\n" +
              "-keep class androidx.room.** { *; }\n" +
              "-keep class androidx.sqlite.** { *; }\n" +
              "-keep public class * extends androidx.room.RoomDatabase\n" +
              "-keep public class * extends androidx.work.Worker\n" +
              "-keep public class * extends androidx.work.ListenableWorker\n" +
              "-keep class * extends androidx.room.Entity\n" +
              "-keep class * extends androidx.room.Dao",

            enableMinifyInReleaseBuilds: !isDiagnostic,
            enableShrinkResourcesInReleaseBuilds: !isDiagnostic,
          },
        },
      ],
    ],
  };
};
