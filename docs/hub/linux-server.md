---
description: De SpotiParty Hub op een Linux-server of in Docker, zonder scherm.
icon: server
---

# Hub op een Linux-server

De Hub heeft geen scherm nodig. Zet hem op een server die altijd aan staat (een NAS, een mini-pc, een
thuisserver met Debian of Ubuntu) en alle schermen in huis gebruiken hem. Het dashboard, de gastenpagina en het
feestscherm zelf komen dan allemaal van die server.

| Adres                               | Wat                                                          |
| ----------------------------------- | ------------------------------------------------------------ |
| `http://<server>:8770/`             | Het dashboard (de eerste keer kies je hier de PIN)           |
| `http://<server>:8770/scherm/`      | Het feestscherm: open het op een tv, tablet of pc            |
| `http://<server>:8770/gast`         | De gastenpagina (Jam, Skip en de quiz)                       |

{% hint style="warning" %}
De Hub hoort in je eigen netwerk. Zet poort 8770 **niet** open in je router en draai hem niet op een server op internet.
{% endhint %}

{% hint style="info" %}
**Proxmox?** Daar maakt één commando een container met de Hub erin: zie [Hub op Proxmox](proxmox.md).
{% endhint %}

## Met het installatiescript (systemd)

Werkt op elke Linux met systemd en Python 3.8 of nieuwer: Debian, Ubuntu, Raspberry Pi OS Lite, Fedora, Arch.
Python installeert het script zelf als het er nog niet is.

```bash
git clone https://github.com/CodeAura/SpotiParty.git
cd SpotiParty
sudo ./server/install.sh
```

Het script:

* zet `hub/` en `web/` in `/opt/spotiparty`;
* maakt een systeemgebruiker `spotiparty` zonder login;
* start de dienst `spotiparty-hub`, ook na een herstart;
* bewaart je instellingen (PIN, Spotify-login, Jam-link) in `/var/lib/spotiparty`.

Aan het eind staat het adres van het dashboard in beeld.

{% hint style="info" %}
**De eerste keer kies je zelf een PIN.** Een nieuwe Hub op een server heeft nog geen PIN: open het dashboard en je krijgt het scherm **Welkom bij je Hub**. Kies daar een PIN van 4 tot 12 cijfers (niet `0000` of `1234`). Doe dit meteen na het installeren: tot er een PIN is, kan iedereen in je netwerk hem kiezen. Een PIN die je later wilt veranderen, pas je aan in het dashboard bij **Hub**.
{% endhint %}

| Optie          | Wat het doet                                                   |
| -------------- | -------------------------------------------------------------- |
| `--port 8770`  | Een andere poort voor het dashboard                            |
| `--firewall`   | Zet poort 8770/tcp en 8771/udp open in ufw of firewalld        |
| `--no-auto-update` | Geen automatische updates (zie hieronder)                  |
| `--uninstall`  | Haalt de dienst en `/opt/spotiparty` weg (je instellingen blijven) |

### Bijwerken gaat vanzelf

Het script zet ook de timer `spotiparty-update` aan. Elke nacht rond **04:30** kijkt die op GitHub of er een nieuwere
release is, en installeert die dan met hetzelfde script. Je instellingen blijven staan.

* Speelt er op dat moment muziek, dan wacht de update tot de volgende nacht: een feest wordt nooit onderbroken.
* Alleen echte releases (`v2.9.0` en zo), nooit half-afgemaakt werk.
* Nu meteen bijwerken: in het dashboard onder **Hub → Updates** zie je je versie en de nieuwste. Druk op **Bijwerken naar …**: de server installeert hem en de Hub start na een halve minuut opnieuw. In de terminal kan het ook: `sudo spotiparty-update` (of `sudo spotiparty-update --now`, ook als er muziek speelt).
* Een server die je installeerde vóór 3.11.5 krijgt de knop na de eerstvolgende update (vannacht, of één keer `sudo spotiparty-update --now`).
* Wat er gebeurde: `journalctl -u spotiparty-update`. Wanneer de volgende keer is: `systemctl list-timers spotiparty-update`.
* Liever zelf bijwerken? Start het script met `--no-auto-update`.

Dit werkt alleen als je SpotiParty met `git clone` hebt neergezet, zoals hierboven.

**Status en logboek:**

```bash
systemctl status spotiparty-hub
journalctl -u spotiparty-hub -f
```

## Met Docker

```bash
git clone https://github.com/CodeAura/SpotiParty.git
cd SpotiParty/server
docker compose up -d --build
docker compose logs hub      # het adres; open het en kies je PIN
```

De container gebruikt `network_mode: host`, zodat Android TV de Hub vanzelf vindt (UDP-broadcast op poort 8771) en
het dashboard het goede adres toont. Dat werkt alleen op Linux. Op Docker Desktop (Mac of Windows) zet je in
`server/docker-compose.yml` de regel `network_mode` uit en de `ports` aan; de tv vul je dan zelf het adres van de Hub in.

**Bijwerken:** naast de Hub draait een kleine container `spotiparty-updater`. Druk in het dashboard onder **Hub → Updates** op **Bijwerken naar …**: de updater haalt de nieuwste release op, bouwt de Hub opnieuw en start hem. Elke nacht rond **04:30** doet hij dat ook vanzelf, behalve als er muziek speelt. De instellingen blijven in het volume `spotiparty-data`.

{% hint style="info" %}
De updater gebruikt de Docker-socket (`/var/run/docker.sock`) om de Hub opnieuw te bouwen. Daarmee kan hij Docker op deze machine besturen. Wil je dat niet, start dan alleen de Hub met `docker compose up -d --build hub` en werk zelf bij met `git pull && docker compose up -d --build hub`.
{% endhint %}

Draaide je de Hub al met Docker vóór 3.11.6? Haal de nieuwe versie één keer zelf op met `git pull && docker compose up -d --build`; daarna staat de updater erbij.

## Spotify koppelen op een server

Zet in je Spotify-app bij **Redirect URIs** ook dit adres (het dashboard toont het ook):

```
https://spotiparty.netlify.app/callback.html
```

Klik dan in het dashboard op **Inloggen bij Spotify**, ook gewoon op je telefoon. Na **Akkoord** stuurt Spotify je browser naar die pagina van de SpotiParty-site, en die stuurt je meteen door naar je Hub: geen adres meer kopiëren en plakken. De pagina bewaart niets en stuurt niets door; de code die Spotify meegeeft werkt alleen samen met een geheim dat alleen je Hub kent.

Heb je dat adres niet toegevoegd, dan kan het nog op de oude manier: na het inloggen opent je browser `127.0.0.1` en lukt dat niet. Kopieer dan het hele adres uit de adresbalk, plak het in het dashboard bij **Muziek bedienen** en klik **Koppelen**.
Zie ook [Spotify koppelen](hub-dashboard.md).

## Schermen aan de server koppelen

* **Android TV:** de app vindt de Hub vanzelf als die in hetzelfde netwerk staat.
* **Een browser, smart-tv of tablet:** open `http://<server>:8770/scherm/`. Een naam geef je mee met
  `?name=Keuken`.
* **Windows- en Mac-app, Raspberry Pi en Home Assistant:** vul bij **Hub** het adres van de server in, bijvoorbeeld
  `http://192.168.1.10:8770`.
