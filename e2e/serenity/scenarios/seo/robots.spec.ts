import { Ensure, equals, includes } from '@serenity-js/assertions';
import { describe, it } from '@serenity-js/playwright-test';
import { CallAnApi, GetRequest, LastResponse, Send } from '@serenity-js/rest';

describe('Caja negra: contrato público para buscadores', () => {
  it('robots.txt responde y protege las rutas privadas', async ({ actor, baseURL }) => {
    await actor.whoCan(CallAnApi.at(baseURL!)).attemptsTo(
      Send.a(GetRequest.to('/robots.txt')),
      Ensure.that(LastResponse.status(), equals(200)),
      Ensure.that(LastResponse.body<string>(), includes('User-agent: *')),
      Ensure.that(LastResponse.body<string>(), includes('Disallow: /admin')),
      Ensure.that(LastResponse.body<string>(), includes('Sitemap:')),
    );
  });
});
