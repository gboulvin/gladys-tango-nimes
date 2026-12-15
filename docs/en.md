# Tango Nîmes

Tango bus network of Nîmes Métropole: service alerts and vehicles in service, from the public real-time feeds.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Tango Nîmes** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

No account and no API key: the defaults read the public GTFS-RT feeds of the network (published on transport.data.gouv.fr). You can change the **alerts feed URL**, the **vehicle positions feed URL**, the **followed lines** (route ids separated by commas, empty for the whole network) and the **refresh interval**. The **Test the feeds** button checks them.

## Usage

Add the **Tango Nîmes network** device from the discovery tab: it has two counters, _Active alerts_ and _Vehicles in service_, kept in history.

## Scenes and dashboards

- **Trigger** "New service alert": fires when a new alert appears (filter by line; variables `line`, `title`, `description`). Alerts already active at startup do not fire it.
- **Action** "Refresh the Tango network": reads the feeds now and returns `alerts` and `vehicles`.
- **Widget** "Tango network": counters, latest alert and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-tango-nimes/issues).
