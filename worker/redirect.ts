// Answers requests the assets binding does not serve, i.e. everything outside BASE_PATH.
// Production hosts go to the canonical URL; other hosts (local dev) stay on their own origin.
// BASE_PATH, CANONICAL_ORIGIN and CANONICAL_HOST_SUFFIX come from cloudflare.config.ts bindings.
interface Env {
  BASE_PATH: string;
  CANONICAL_ORIGIN: string;
  CANONICAL_HOST_SUFFIX: string;
}

export default {
  fetch(request: Request, env: Env) {
    const { BASE_PATH, CANONICAL_ORIGIN, CANONICAL_HOST_SUFFIX } = env;
    const url = new URL(request.url);
    if (
      url.pathname === BASE_PATH ||
      url.pathname.startsWith(`${BASE_PATH}/`)
    ) {
      return new Response('Not Found', { status: 404 });
    }
    const origin = url.hostname.endsWith(CANONICAL_HOST_SUFFIX)
      ? CANONICAL_ORIGIN
      : url.origin;
    return Response.redirect(
      `${origin}${BASE_PATH}${url.pathname}${url.search}`,
      308
    );
  },
};
