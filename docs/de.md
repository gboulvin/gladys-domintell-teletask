# Domintell / Teletask

Steuern Sie die Ausgänge (Lichter, Relais) einer verdrahteten Domintell-Hausautomation lokal über Gladys.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und den Store für externe Integrationen.
2. Suchen Sie **Domintell / Teletask** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Tragen Sie die **Gateway-Adresse** (DGQG02/04 oder DNET01/02 im lokalen Netz), den **Port** (Standard 17481) sowie **Benutzername** / **Passwort** ein, falls das Gateway Benutzer verwaltet. Listen Sie Ihre Ausgänge unter **Ausgänge** auf, durch `;` getrennt, jeweils als `MODUL:SERIE:KANAL:light|switch:Name`, zum Beispiel `BIR:0A1B2C:1:light:Küche; BIR:0A1B2C:2:switch:Pumpe`. `light` oder `switch` ist optional (Standard: switch). Prüfen Sie die Anmeldung mit **Verbindung testen** und speichern Sie: Die Ausgänge erscheinen im Entdeckungs-Tab.

## Szenen und Dashboards

- Auslöser **Ausgang geändert**: ein Ausgang wurde ein- oder ausgeschaltet (Filter nach Ausgang und Zustand; Variablen `name`, `state`).
- Auslöser **Gateway-Verbindung geändert**: das Gateway wurde verbunden oder ist nicht erreichbar.
- Aktion **Ausgang schalten**: ein-, ausschalten oder umschalten.
- Aktion **Zustände aktualisieren**: das Gateway meldet alle Ausgänge erneut.
- Widget **Domintell-Gateway**: Verbindung, Ausgänge live und Aktualisieren-Schaltfläche.

## Einschränkungen

Die Integration spricht nur in Ihrem lokalen Netz mit dem Gateway. Unterstützt werden nur Ein/Aus-Ausgänge; Dimmer, Rollläden, Sensoren und **Teletask** sind noch nicht umgesetzt. Die Befehlssyntax folgt der LightProtocol-Dokumentation von Domintell und wurde noch nicht an echter Hardware geprüft: Bitte melden Sie Abweichungen in den Issues.

## Hilfe

Melden Sie Probleme in den Issues des Repositorys; veröffentlichen Sie dort nie Ihr Passwort.
