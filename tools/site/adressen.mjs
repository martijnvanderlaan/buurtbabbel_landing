// In de browser begint een adres als "/assets/site/termijn.js" bij de hoofdmap van de site. Node kent die map niet: een test die
// een script van de site gebruikt, haalt eerst dit bestand binnen.

import { register } from "node:module";

const root = new URL("../../", import.meta.url).href;
register("data:text/javascript," + encodeURIComponent(`export const resolve = (name, context, next) =>
  next(name.startsWith("/assets/") ? new URL(name.slice(1).split("?")[0], "${root}").href : name, context);`));
