// The website is plain files from _site/. The one thing made on the spot is
// /rooms.json: the booked times for the LEC and the Harvester, from Planning Center.
import { rooms } from "./rooms.js";

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === "/rooms.json") return rooms(env);
    return env.ASSETS.fetch(request);
  },
};
