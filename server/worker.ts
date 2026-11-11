import { handleNavigation } from './navigation';
interface Env { ASSETS: { fetch(request: Request): Promise<Response> } }
export default { async fetch(request: Request, env: Env) { return handleNavigation(request) ?? env.ASSETS.fetch(request); } };
