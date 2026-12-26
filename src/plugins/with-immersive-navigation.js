const { withMainActivity } = require("@expo/config-plugins");

const MARKER = "EVORANGE_IMMERSIVE_NAVIGATION";

function withImmersiveNavigation(config) {
  return withMainActivity(config, (config) => {
    let contents = config.modResults.contents;

    // Evitar duplicar el código al ejecutar prebuild nuevamente.
    if (contents.includes(MARKER)) {
      return config;
    }

    const onCreatePattern = /super\.onCreate\((?:null|savedInstanceState)\)/;

    if (!onCreatePattern.test(contents)) {
      throw new Error(
        "EvoRange: no se encontró super.onCreate() en MainActivity.",
      );
    }

    // Activar el modo inmersivo al iniciar la actividad.
    contents = contents.replace(
      onCreatePattern,
      (match) => `${match}\n    applyImmersiveNavigation()`,
    );

    const immersiveMethods = `
  // ${MARKER}

  private fun applyImmersiveNavigation() {
    if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.R) {
      val controller = window.insetsController ?: return

      controller.systemBarsBehavior =
        android.view.WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE

      controller.hide(android.view.WindowInsets.Type.navigationBars())
    } else {
      @Suppress("DEPRECATION")
      window.decorView.systemUiVisibility = (
        android.view.View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
          or android.view.View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
          or android.view.View.SYSTEM_UI_FLAG_LAYOUT_STABLE
          or android.view.View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
      )
    }
  }

  override fun onWindowFocusChanged(hasFocus: Boolean) {
    super.onWindowFocusChanged(hasFocus)

    if (hasFocus) {
      applyImmersiveNavigation()
    }
  }
`;

    // Añadir los métodos antes del cierre de MainActivity.
    const classClosing = contents.lastIndexOf("}");

    if (classClosing === -1) {
      throw new Error("EvoRange: no se encontró el cierre de MainActivity.");
    }

    contents =
      contents.slice(0, classClosing) +
      immersiveMethods +
      "\n" +
      contents.slice(classClosing);

    config.modResults.contents = contents;

    return config;
  });
}

module.exports = withImmersiveNavigation;
