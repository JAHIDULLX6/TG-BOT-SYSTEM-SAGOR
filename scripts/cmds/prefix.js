const config = require("../../config.json");

module.exports = {
  config: {
    name: "prefix",
    aliases: ["showprefix"],
    author: "SaGor",
    role: 0,
    cooldown: 3,
    description: "Show current bot prefix",
    category: "info",
    usePrefix: false
  },

  onStart: async ({ bot, chatId }) => {
    try {
      const prefix = config.prefix || "No Prefix";

      const text =
`╔════════════════════╗
   🤖 𝗕𝗢𝗧 𝗣𝗥𝗘𝗙𝗜𝗫
╠════════════════════╣
   🌐 Current : ${prefix}
╚════════════════════╝`;

      bot.sendMessage(chatId, text);

    } catch {
      bot.sendMessage(chatId, "❌ Prefix fetch failed");
    }
  }
};