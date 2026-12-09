# Domintell / Teletask

Controle desde Gladys, en local, las salidas (luces, relés) de una instalación domótica cableada Domintell.

## Instalación

1. En Gladys, abra **Integraciones** y la tienda de integraciones externas.
2. Busque **Domintell / Teletask** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor.

## Configuración

Indique la **Dirección de la pasarela** (DGQG02/04 o DNET01/02 de su red local), el **Puerto** (17481 por defecto) y el **Nombre de usuario** / la **Contraseña** si la pasarela gestiona usuarios. Liste sus salidas en **Salidas**, separadas por `;`, cada una como `MÓDULO:SERIE:CANAL:light|switch:Nombre`, por ejemplo `BIR:0A1B2C:1:light:Cocina; BIR:0A1B2C:2:switch:Bomba`. `light` o `switch` es opcional (switch por defecto). Use **Probar la conexión** para comprobar el acceso y guarde: las salidas aparecen en la pestaña de descubrimiento.

## Escenas y paneles

- Disparador **Salida modificada**: una salida se encendió o apagó (filtro por salida y estado; variables `name`, `state`).
- Disparador **Conexión de pasarela modificada**: la pasarela se conectó o dejó de ser accesible.
- Acción **Controlar una salida**: encender, apagar o invertir una salida.
- Acción **Actualizar los estados**: pedir a la pasarela que informe de todas las salidas.
- Widget **Pasarela Domintell**: conexión, salidas en vivo y botón de actualización.

## Límites

La integración solo habla con la pasarela en su red local. Solo se admiten salidas de encendido/apagado; reguladores, persianas, sensores y **Teletask** aún no están implementados. La sintaxis de los comandos sigue la documentación LightProtocol de Domintell y aún no se ha probado con hardware real: comunique cualquier diferencia en las issues.

## Ayuda

Comunique los problemas en las issues del repositorio; nunca publique su contraseña.
