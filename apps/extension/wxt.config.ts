import { defineConfig } from "wxt";

export default defineConfig({
  srcDir: "src",
  modules: ["@wxt-dev/module-react"],
  manifestVersion: 3,
  manifest: {
    name: "Undoom",
    description: "Short sessions on the sites you doomscroll, with a rest between them.",
    permissions: ["storage", "idle", "identity", "declarativeNetRequestWithHostAccess"],
    // Blocked sites can be any custom domain, and the API host is covered by it too.
    host_permissions: ["<all_urls>"],
    // declarativeNetRequest can only redirect to extension pages that are web accessible.
    web_accessible_resources: [{ resources: ["blocked.html"], matches: ["<all_urls>"] }],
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
  },
});
