#!/bin/sh
# The "updater" service in server/docker-compose.yml: updates the SpotiParty Hub container to the newest release on
# GitHub (the highest v* tag). It runs next to the Hub with the repository in /src, the Hub's data volume in /data
# and the Docker socket, and:
#   * every night at about 04:30 (local time): only when no music plays;
#   * when you press "Bijwerken" in the dashboard (the Hub drops /data/update-now): right away.
# Progress goes to /data/update-status.json, which the dashboard shows under Hub -> Updates.
set -u
DATA=/data
SRC=/src
PORT="${PORT:-8770}"

status() {
  printf '{"state": "%s", "msg": "%s", "at": %s}\n' "$1" "$2" "$(date +%s)" > "$DATA/update-status.json"
}

playing() {
  # The guest page's state names the song only while something plays.
  wget -qO- "http://127.0.0.1:$PORT/api/guest?voter=docker-updater" 2>/dev/null | grep -q '"song": {'
}

update() {   # $1: now | night
  status checking "Zoeken naar een nieuwe versie..."
  cd "$SRC" || { status error "De map met SpotiParty ontbreekt in de updater."; return; }
  owner="$(stat -c %u:%g "$SRC")"
  if ! git fetch -q --tags --force origin; then
    status error "GitHub niet bereikbaar. Probeer het later opnieuw."; return
  fi
  latest="$(git tag -l 'v[0-9]*' --sort=-v:refname | head -1)"
  if [ -z "$latest" ]; then status error "Geen release gevonden op GitHub."; return; fi
  if git merge-base --is-ancestor "$latest" HEAD; then
    chown -R "$owner" .git; status uptodate "SpotiParty is al bijgewerkt."; return
  fi
  if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
    chown -R "$owner" .git; status error "Er zijn eigen wijzigingen in de SpotiParty-map: niet bijgewerkt."; return
  fi
  if [ "$1" = night ] && playing; then
    chown -R "$owner" .git; status waiting "Er speelt muziek: $latest komt de volgende nacht, of druk op Bijwerken."; return
  fi
  status installing "Bijwerken naar $latest... De Hub start zo opnieuw."
  git -c advice.detachedHead=false checkout -q "$latest"
  chown -R "$owner" .   # git ran as root here: the folder stays yours
  # The same Compose project as the Hub (its volume, so the settings, stay).
  project="$(docker inspect spotiparty-hub --format '{{ index .Config.Labels "com.docker.compose.project" }}' 2>/dev/null)"
  if ! docker compose -p "${project:-server}" -f "$SRC/server/docker-compose.yml" up -d --build hub; then
    status error "Bouwen van de nieuwe Hub mislukte. Kijk in het logboek: docker logs spotiparty-updater"
    return
  fi
  exec sh "$0"   # the updater of the new release from now on
}

git config --global --add safe.directory "$SRC" 2>/dev/null
night=""
echo "SpotiParty-updater: elke nacht rond 04:30, en als het dashboard erom vraagt."
while true; do
  if [ -e "$DATA/update-now" ]; then
    rm -f "$DATA/update-now"
    update now
  fi
  if [ "$(date +%H%M)" = 0430 ] && [ "$night" != "$(date +%F)" ]; then
    night="$(date +%F)"
    update night
  fi
  sleep 5
done
