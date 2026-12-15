# Tango Nîmes

Red de autobuses Tango de Nîmes Métropole: avisos de servicio y vehículos en circulación, desde los feeds públicos en tiempo real.

## Instalación

1. En Gladys, abre **Integraciones** y luego la tienda de integraciones externas.
2. Busca **Tango Nîmes** y haz clic en **Instalar**.
3. Espera a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Sin cuenta ni clave de API: los valores por defecto leen los feeds públicos GTFS-RT de la red (publicados en transport.data.gouv.fr). Puedes cambiar la **URL del feed de avisos**, la **URL del feed de posiciones**, las **líneas seguidas** (identificadores separados por comas, vacío para toda la red) y el **intervalo de actualización**. El botón **Probar los feeds** los comprueba.

## Uso

Añade el dispositivo **Tango Nîmes network** desde la pestaña de descubrimiento: tiene dos contadores, _Avisos activos_ y _Vehículos en servicio_, con historial.

## Escenas y paneles

- **Disparador** «Nuevo aviso de servicio»: se activa cuando aparece un aviso nuevo (filtro por línea; variables `line`, `title`, `description`). Los avisos ya activos al arrancar no lo activan.
- **Acción** «Actualizar la red Tango»: lee los feeds ahora y devuelve `alerts` y `vehicles`.
- **Widget** «Red Tango»: contadores, último aviso y un botón para actualizar.

## Ayuda

¿Una pregunta o un problema? Pregunta en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abre un issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-tango-nimes/issues).
