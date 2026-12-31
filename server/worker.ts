import { handleNavigation } from './navigation.ts';

interface Env {
  /** The built site in dist/client, set up in wrangler.jsonc. */
  ASSETS: { fetch(request: Request): Promise<Response> };
}

/** The deployed server, a Cloudflare Worker. Answers ring links and leaves the rest to the built site. */
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return handleNavigation(request) ?? env.ASSETS.fetch(request);
  },
};
