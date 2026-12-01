import { defineConfig } from "wxt";

export default defineConfig({
  srcDir: "src",
  modules: ["@wxt-dev/module-react"],
  manifestVersion: 3,
  manifest: ({ browser }) => ({
    name: "Undoom",
    description: "Short sessions on the sites you doomscroll, with a rest between them.",
    permissions: ["storage", "idle", "identity", "declarativeNetRequestWithHostAccess"],
    // Blocked sites can be any custom domain, and the API host is covered by it too.
    host_permissions: ["<all_urls>"],
    // declarativeNetRequest can only redirect to extension pages that are web accessible.
    web_accessible_resources: [{ resources: ["blocked.html"], matches: ["<all_urls>"] }],
    ...(browser === "firefox" && {
      browser_specific_settings: {
        gecko: {
          id: "undoom@seria.moe",
          strict_min_version: "140.0",
          // Installed copies keep checking the URL they were installed with, so this must never move.
          // Every tagged release ships an updates.json, and this path follows the one marked Latest.
          update_url: "https://github.com/seriaati/undoom/releases/latest/download/updates.json",
          // Time spent on the user's limited sites is synced to the Undoom server.
          data_collection_permissions: { required: ["browsingActivity"] },
        },
      },
    }),
    // Pins the Chrome extension ID (eikpaklegmhpkogfghmjmcgpkfldlbnk), which is otherwise derived from
    // the folder an unpacked copy is loaded from. The sign-in page only accepts this ID's redirect.
    ...(browser === "chrome" && {
      key: "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAtcU/BnUqLgQAO28llNfh6Ucz/N1VBNqS8Q5cbifO6cCJz4mac5u+H9uv27YIEOP0dHGKs4L6IhBba0vfnEcco9tcTUWjg/VB5IojW1zYSf39U6pdJBTOPL2nmgvfs++Tf4BwvWyB4xakSOGjTSodCK2pCR22fbUSL2q1aGApcHEAylTSn+Pv4xz3zk4Zef7GHQIeaPHAYdTybDEgKGlhZDt8/16Zql8kAMHj8ymMr+s/BPA7LVen7qIGdRwbCYHtb94T5+FDqZWPbkb6box4ubayxOsHub4UHmE+yh/5ooXq27SZCjuES7eRq0N8pqT/jkqD9wiz3ykv2j14gMBeZQIDAQAB",
    }),
  }),
});
