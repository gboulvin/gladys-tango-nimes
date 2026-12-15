// -----------------------------------------------------------------------------
// Dashboard widget: the state of the Tango network at a glance.
// Live tiles follow the published device states; the status row and the
// button are computed from the last reading (src/network.js).
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { network } from './devices/network.js';
import { snapshot } from './network.js';

const logger = createLogger({ name: 'widgets' });

export const NETWORK_STATUS_WIDGET = 'network_status';
const ACTIONS = { REFRESH: 'refresh' };

export const WIDGETS = {
  [NETWORK_STATUS_WIDGET]: {
    async get(gladys) {
      logger.debug(`onWidgetGet <- ${NETWORK_STATUS_WIDGET}`);
      const latest = snapshot.latestAlert;
      const quiet = {
        en: 'No active alert',
        fr: 'Aucune alerte',
        de: 'Keine Meldung',
        es: 'Sin avisos',
      };
      return {
        ttl_seconds: 300,
        components: [
          {
            type: 'value',
            label: { en: 'Alerts', fr: 'Alertes', de: 'Meldungen', es: 'Avisos' },
            icon: 'alert-triangle',
            device_feature: network.featureId(gladys, 'ALERTS'),
          },
          {
            type: 'value',
            label: { en: 'Vehicles', fr: 'Véhicules', de: 'Fahrzeuge', es: 'Vehículos' },
            icon: 'truck',
            device_feature: network.featureId(gladys, 'VEHICLES'),
          },
          {
            type: 'status',
            items: [
              {
                label: {
                  en: 'Latest alert',
                  fr: 'Dernière alerte',
                  de: 'Letzte Meldung',
                  es: 'Último aviso',
                },
                icon: 'info',
                value: latest ? (latest.header || latest.id).slice(0, 80) : quiet,
                color: latest ? WIDGET_COLORS.WARNING : WIDGET_COLORS.SUCCESS,
              },
            ],
          },
          {
            type: 'button',
            label: { en: 'Refresh', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${NETWORK_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        const { alerts } = await network.refresh(gladys, config);
        return {
          en: `Updated: ${alerts ?? 0} active alert(s).`,
          fr: `Actualisé : ${alerts ?? 0} alerte(s) active(s).`,
          de: `Aktualisiert: ${alerts ?? 0} aktive Meldung(en).`,
          es: `Actualizado: ${alerts ?? 0} aviso(s) activo(s).`,
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Nudge the core to re-pull every widget now. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
