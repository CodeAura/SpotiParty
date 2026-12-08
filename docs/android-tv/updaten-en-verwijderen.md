---
description: Een nieuwe versie op de tv zetten, of SpotiParty weer weghalen.
icon: arrows-rotate
---

# Updaten en verwijderen

## Een nieuwe versie installeren

Meestal hoeft dat niet: het scherm komt van de Hub en is dus altijd zo nieuw als de Hub. Staat in de release-notes dat de tv-app zelf nieuw is, doe dan dit:


1. Zet op de tv **foutopsporing** weer even aan (zie [stap 1](stap-1-debuggen.md)).
2. Download de nieuwste [`SpotiParty-androidtv.apk`](https://github.com/CodeAura/SpotiParty/releases/latest/download/SpotiParty-androidtv.apk).
3. Installeer over de oude versie heen. Je instellingen (naam en Hub-adres) blijven bewaard:

```bash
adb connect 192.168.1.50
adb install -r SpotiParty-androidtv.apk
```

4. Zet foutopsporing weer uit.

{% hint style="warning" %}
**Bouwde je de app vroeger zelf?** Dan heeft die een andere sleutel dan de app bij de release. Android weigert de update dan met `INSTALL_FAILED_UPDATE_INCOMPATIBLE`. Verwijder in dat geval één keer de oude app (zie hieronder) en installeer de nieuwe. Je moet daarna ook de toegang uit [stap 4](stap-4-toegang-geven.md) opnieuw instellen. De tv vindt de Hub daarna vanzelf weer. Daarna gaan updates gewoon over de oude heen.
{% endhint %}

## Verwijderen

{% tabs %}
{% tab title="Via de tv" %}
Ga naar **Instellingen → Apps**, kies **SpotiParty** en dan **Verwijderen**.
{% endtab %}

{% tab title="Via ADB" %}
```bash
adb uninstall io.github.cleanyourtv.partymode
```
{% endtab %}
{% endtabs %}

Met de app verdwijnen ook alle instellingen: SpotiParty slaat niets op buiten de tv.
