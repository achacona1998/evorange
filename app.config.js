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
      ...(config.plugins || []).map(plugin => {
        if (Array.isArray(plugin) && plugin[0] === 'expo-build-properties') {
          return [
            'expo-build-properties',
            {
              ...plugin[1],
              android: {
                ...plugin[1].android,
                // Si es diagnóstico, desactivamos minificación para confirmar si R8 es la causa
                minifyEnabled: !isDiagnostic,
                shrinkResources: !isDiagnostic,
              }
            }
          ];
        }
        return plugin;
      })
    ]
  };
};
