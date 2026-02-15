module.exports = {
  config: {
    name: "pfp",
    author: "SaGor",
    role: 0,
    cooldown: 5,
    description: "Get user profile photo",
    usePrefix: true
  },

  onStart: async ({ bot, chatId, msg }) => {
    try {
      const userId = msg.reply_to_message
        ? msg.reply_to_message.from.id
        : msg.from.id;

      const photos = await bot.getUserProfilePhotos(userId, { limit: 1 });

      if (!photos.total_count)
        return bot.sendMessage(chatId, "❌ No profile photo found");

      const fileId = photos.photos[0][photos.photos[0].length - 1].file_id;

      bot.sendPhoto(chatId, fileId, {
        caption: "🖼 Profile Photo",
        reply_to_message_id: msg.message_id
      });

    } catch (err) {
      bot.sendMessage(chatId, "❌ Failed to get profile photo");
      console.error(err);
    }
  }
};