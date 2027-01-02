/** math.uwatering.com. Passes every request to the Worker that runs the site. */
export default {
  fetch: (request, env) => env.SITE.fetch(request),
};
