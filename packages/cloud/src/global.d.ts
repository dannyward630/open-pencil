// Single-file components as plain TypeScript sees them; `bun run typecheck` reads the components
// themselves through the content mapper its tsconfigs name.
declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<object, object, unknown>
  export default component
}
