const axios = require("axios");

module.exports = {
  config: {
    name: "ss",
    author: "SaGor",
    role: 0,
    category: "image",
    usePrefix: true
  },

  onStart: async ({ bot, chatId, args }) => {
    try {
      if (!args[0])
        return bot.sendMessage(chatId, "⚠️ Enter website URL");

      const url = `https://image.thum.io/get/width/1920/crop/1080/fullpage/${args[0]}`;

      const res = await axios({
        url,
        method: "GET",
        responseType: "stream"
      });

      bot.sendPhoto(chatId, res.data, {
        caption: "📸 Website Screenshot"
      });

    } catch {
      bot.sendMessage(chatId, "❌ Screenshot failed");
    }
  }
};