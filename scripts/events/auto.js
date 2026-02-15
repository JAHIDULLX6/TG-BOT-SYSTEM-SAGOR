const fs = require("fs");
const path = require("path");
const { downloadVideo } = require("sagor-video-downloader");

module.exports = {
  config: {
    name: "autovideo",
    description: "Auto download video from any link sent",
    prefix: false,
    role: 0
  },

  handleEvent: async function ({ event, api }) {
    try {
      const chatId = event.message?.chat?.id;
      const text = event.message?.text || "";

      if (!text) return;

      const urlMatch = text.match(/https?:\/\/[^\s]+/);
      if (!urlMatch) return;

      const url = urlMatch[0];

      // Wait message
      const waitMsg = await api.sendMessage(
        chatId,
        "⏳ Downloading video, please wait...",
        { reply_to_message_id: event.message.message_id }
      );

      // Download video
      const { title, filePath } = await downloadVideo(url);

      if (!fs.existsSync(filePath)) {
        throw new Error("File not found after download");
      }

      const markup = {
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: "🤖 BOT OWNER: SAGOR",
                url: "https://t.me/xxSaGorxx"
              }
            ]
          ]
        }
      };

      // Send video
      await api.sendVideo(
        chatId,
        fs.createReadStream(filePath),
        {
          caption: `🎬 Title: ${title || "Unknown"}`,
          reply_to_message_id: event.message.message_id,
          ...markup
        }
      );

      // Delete wait message
      await api.deleteMessage(chatId, waitMsg.message_id);

      // Delete temp file safely
      fs.unlink(filePath, () => {});

    } catch (err) {
      console.error("Autovideo Error:", err);

      await api.sendMessage(
        event.message.chat.id,
        "❌ Video download failed!",
        { reply_to_message_id: event.message.message_id }
      );
    }
  }
};