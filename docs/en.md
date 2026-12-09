# Domintell / Teletask

Control the outputs (lights, relays) of a Domintell wired home automation system from Gladys, locally.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Domintell / Teletask** and click **Install**.
3. Wait for the container to start.

## Configuration

Fill in the **Gateway address** (DGQG02/04 or DNET01/02 on your local network), the **Port** (17481 by default), and the **User name** / **Password** if the gateway manages users. List your outputs in **Outputs**, separated by `;`, each as `MODULE:SERIAL:CHANNEL:light|switch:Name`, for example `BIR:0A1B2C:1:light:Kitchen; BIR:0A1B2C:2:switch:Pump`. `light` or `switch` is optional (switch by default). Use **Test the connection** to check the login, then save: the outputs show up in the discovery tab.

## Scenes and dashboards

- Trigger **Output changed**: an output switched on or off (filter by output and state; variables `name`, `state`).
- Trigger **Gateway connection changed**: the gateway connected or became unreachable.
- Action **Set an output**: switch on, off or toggle an output.
- Action **Refresh the statuses**: ask the gateway to report every output.
- Widget **Domintell gateway**: connection, live outputs and a refresh button.

## Limits

The integration talks to the gateway only on your local network. Only on/off outputs are supported; dimmers, shutters, sensors and **Teletask** are not implemented yet. The command syntax follows Domintell's LightProtocol documentation and has not been checked against real hardware yet: please report any difference in the issues.

## Help

Report problems in the repository issues; never post your password in them.
