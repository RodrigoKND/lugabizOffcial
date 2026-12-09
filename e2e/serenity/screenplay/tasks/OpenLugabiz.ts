import { Task } from '@serenity-js/core';
import { Navigate } from '@serenity-js/web';

/** El actor abre una ruta de la app (solo por URL: caja negra). */
export const OpenLugabiz = {
  at: (path = '/') => Task.where(`#actor opens Lugabiz at ${path}`, Navigate.to(path)),
};
