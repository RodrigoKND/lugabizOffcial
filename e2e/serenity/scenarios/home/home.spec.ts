import { describe, it } from '@serenity-js/playwright-test';
import { AppScreen } from '../../screenplay/questions/AppScreen';
import { OpenLugabiz } from '../../screenplay/tasks/OpenLugabiz';

describe('Entrar a Lugabiz', () => {
  it('muestra la Home con su título', async ({ actor }) => {
    await actor.attemptsTo(OpenLugabiz.at('/'), AppScreen.hasTitleWith('Lugabiz'), AppScreen.isNotBlank());
  });

  it('no deja la pantalla en blanco ante una ruta inexistente', async ({ actor }) => {
    await actor.attemptsTo(OpenLugabiz.at('/ruta-que-no-existe'), AppScreen.isNotBlank());
  });
});
