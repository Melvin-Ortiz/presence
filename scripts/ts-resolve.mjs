// Lets plain Node load the app's TypeScript sources that import siblings without an extension
// ('./content/terminos'). Node 22 strips the types; this hook only adds the missing ".ts".
// Registered by the build scripts that read src/ (scripts/build-legal.mjs).
export async function resolve(specifier, context, next) {
  try {
    return await next(specifier, context);
  } catch (err) {
    if (err?.code !== 'ERR_MODULE_NOT_FOUND' || !/^\.{1,2}\//.test(specifier)) throw err;
    return next(`${specifier}.ts`, context);
  }
}
