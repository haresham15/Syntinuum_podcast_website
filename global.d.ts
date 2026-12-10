// Plain CSS side-effect imports (app/globals.css, lenis/dist/lenis.css) need a declaration that does not
// depend on generated .next types, so a clean checkout typechecks.
declare module "*.css";
