// -----------------------------------------------------------------------------
// Connection status shown in the Configuration screen.
//
// "Connected" here means "the FDJ results can be read": distinct from the
// container state, an integration can be RUNNING while the FDJ API is down.
// Reported on change only, not on every poll.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'status' });

export const FDJ_UNREACHABLE_MESSAGE = {
  en: 'The FDJ results cannot be read right now, retrying at the next refresh.',
  fr: 'Les résultats FDJ sont illisibles pour le moment, nouvel essai au prochain rafraîchissement.',
  de: 'Die FDJ-Ergebnisse sind gerade nicht abrufbar, neuer Versuch bei der nächsten Aktualisierung.',
  es: 'Los resultados de la FDJ no se pueden leer ahora, nuevo intento en la próxima actualización.',
};

export function createConnectionReporter(gladys) {
  let reported;
  return {
    async ok() {
      if (reported !== true) {
        reported = true;
        await gladys.setConnectionStatus(true);
      }
    },
    async failed(err) {
      logger.warn('FDJ results unreachable', err.message);
      if (reported !== false) {
        reported = false;
        await gladys.setConnectionStatus(false, FDJ_UNREACHABLE_MESSAGE);
      }
    },
    // Forget what was reported: the next outcome is reported again (after a
    // reconnection, Gladys may have lost it).
    reset() {
      reported = undefined;
    },
  };
}
