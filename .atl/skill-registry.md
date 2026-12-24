# Skill Registry - EvoRange

## Project Context
- **Stack**: React Native 0.88, Expo 58, TypeScript, Expo Router, SQLite (expo-sqlite), Drizzle ORM.
- **Architecture**: Clean Architecture / DDD (src/domain, src/data, src/platform, src/ui).
- **Conventions**: AGENTS.md, CLAUDE.md.
- **Testing**: Jest + jest-expo.

## Registered Skills
- **fe-react**: Implementación de UI en React Native.
- **css-tailwind**: (No aplica directamente, se usa StyleSheet en RN).
- **db-sql**: Modelado de datos con SQLite y Drizzle.
- **git-commit**: Commits convencionales.
- **brainstorming**: Exploración de requerimientos y diseño.
- **test-driven-development**: Pruebas con Jest.
- **sdd-***: Spec-Driven Development.

## Project Instructions
See [AGENTS.md](file:///d:/Proyectos%20Portafolio/3-%20Idea/EvoRange/evorange/AGENTS.md) for Expo-specific rules and commands.
- Use `npx expo install` for dependencies.
- Navigation via Expo Router in `src/app/`.
- No hand-editing of `ios/` or `android/` folders.
