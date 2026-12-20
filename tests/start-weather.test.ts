import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import nextConfig from "../next.config.ts";

/**
 * "Weather on Start" (app build 51, 3.9.5; the app's ADR-283). The app's
 * source of truth is lib/features/home/data/start_weather.dart: a person who
 * switches the weather on types a city, the app asks OpenStreetMap's
 * Nominatim for that city and MET Norway for the forecast, and before a city
 * search it reads https://yovoice.app/app-config/start-weather.json, the
 * switch Nominatim's usage policy asks for. These tests pin the file the app
 * reads, the headers the web app needs to read it, and the policy's account
 * of what leaves the device.
 */

function prose(relativePath: string): string {
  return readFileSync(new URL(relativePath, import.meta.url), "utf8")
    .replace(/\{"\s*"\}/g, " ")
    .replace(/<\/?[A-Za-z][^>]*>/g, " ")
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");
}

const privacy = prose("../src/app/(marketing)/privacy/page.tsx");

test("the switch file is the JSON the app understands, with the search on", () => {
  const raw = readFileSync(new URL("../public/app-config/start-weather.json", import.meta.url), "utf8");
  const config: unknown = JSON.parse(raw);
  assert.ok(config && typeof config === "object" && !Array.isArray(config));
  const entries = Object.entries(config as Record<string, unknown>);
  // The app reads these two keys and nothing else; the file is public, so it
  // carries no other data.
  for (const [key] of entries) assert.ok(["citySearch", "citySearchHost"].includes(key), key);
  const { citySearch, citySearchHost } = config as { citySearch?: unknown; citySearchHost?: unknown };
  assert.equal(citySearch, true);
  // A host, when one is set, is a bare lower-case host name: no scheme, no path.
  if (citySearchHost !== undefined) {
    assert.equal(typeof citySearchHost, "string");
    assert.match(citySearchHost as string, /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/);
  }
});

test("the web app may read the switch, and a change reaches the apps within minutes", async () => {
  const entries = await nextConfig.headers!();
  const rule = entries.find(({ source }) => source === "/app-config/:path*");
  assert.ok(rule, "missing headers for /app-config");
  const headers = new Map(rule.headers.map(({ key, value }) => [key.toLowerCase(), value]));
  assert.equal(headers.get("access-control-allow-origin"), "*");
  const cache = headers.get("cache-control") ?? "";
  assert.match(cache, /\bpublic\b/);
  const maxAge = Number(/max-age=(\d+)/.exec(cache)?.[1]);
  assert.ok(maxAge > 0 && maxAge <= 300, cache);
  // A shared cache must not hold the file longer than a browser does.
  const shared = /s-maxage=(\d+)/.exec(cache);
  if (shared) assert.ok(Number(shared[1]) <= 300, cache);
});

test("the policy names both weather services and what each receives", () => {
  assert.match(privacy, /Weather on Start/);
  assert.match(privacy, /Settings → Appearance/);
  assert.match(privacy, /off until you turn it on/);
  assert.match(privacy, /turning the weather off erases both/);
  assert.match(privacy, /in app build 51 and later/);
  // The city search.
  assert.match(privacy, /OpenStreetMap Foundation/);
  assert.match(privacy, /Nominatim/);
  assert.match(privacy, /nominatim\.openstreetmap\.org/);
  assert.match(privacy, /the text you typed and your app language/);
  assert.match(privacy, /only when you press Search/);
  // The forecast.
  assert.match(privacy, /MET Norway/);
  assert.match(privacy, /Norwegian Meteorological Institute/);
  assert.match(privacy, /api\.met\.no/);
  assert.match(privacy, /rounded to two decimal places \(about one kilometre\)/);
  assert.match(privacy, /no more than once an hour, while you use the app/);
  // What both see, and what neither gets.
  assert.match(privacy, /Both services see your IP address/);
  assert.match(privacy, /YOVoice\/1 support@yovoice\.app/);
  assert.match(privacy, /Neither receives your account identifier or anything from your profile/);
  assert.match(privacy, /stored on your device only, not on our servers/);
  assert.match(privacy, /© OpenStreetMap contributors/);
});

test("the policy still says the device's location is never used", () => {
  assert.match(privacy, /We do not collect your location: the app requests no location permission/);
  assert.match(privacy, /never uses your device's location/);
  // The two services act for themselves: they are not in the list of
  // providers that work on our instructions.
  const list = privacy.slice(privacy.indexOf("acting on our instructions"), privacy.indexOf("Bug reports are stored"));
  assert.doesNotMatch(list, /OpenStreetMap|MET Norway/);
});

test("the docs say how to switch the city search off", () => {
  const status = readFileSync(new URL("../PROJECT_STATUS.md", import.meta.url), "utf8").replace(/\s+/g, " ");
  assert.match(status, /public\/app-config\/start-weather\.json/);
  assert.match(status, /"citySearch": false/);
});
