module.exports = ({ config }) => {
  const isDiagnostic = process.env.APP_VARIANT === 'diagnostic';

  return {
    ...config,
    name: isDiagnostic ? "EvoRange (Diag)" : "EvoRange",
    slug: "evorange",
    android: {
      ...config.android,
      // Se mantiene el package para que EAS lo reconozca
      package: "com.achadev.evorange",
    },
    plugins: [
      [
        'expo-build-properties',
        {
          android: {
            buildArchs: ["armeabi-v7a", "arm64-v8a"],
            kotlinVersion: "1.9.24",
            // Reglas de ProGuard para proteger WorkManager y Room
            extraProguardRules: "-keep class androidx.work.impl.WorkDatabase_Impl { *; }\n-keep class androidx.work.impl.WorkDatabase { *; }\n-keep class androidx.work.** { *; }\n-keep class androidx.room.** { *; }\n-keep class androidx.sqlite.** { *; }\n-keep public class * extends androidx.room.RoomDatabase\n-keep public class * extends androidx.work.Worker\n-keep public class * extends androidx.work.ListenableWorker\n-keep class * extends androidx.room.Entity\n-keep class * extends androidx.room.Dao",
            // Propiedades de compilación basadas en el perfil
            enableMinifyInReleaseBuilds: !isDiagnostic,
            enableShrinkResourcesInReleaseBuilds: !isDiagnostic,
          }
        }
      ],
      ...(config.plugins || []).filter(p => 
        !(Array.isArray(p) && p[0] === 'expo-build-properties')
      )
    ]
  };
};
