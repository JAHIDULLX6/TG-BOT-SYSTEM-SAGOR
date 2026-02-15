const config = require("../../config.json");

module.exports = {
  config: {
    name: "globalprefix",
    author: "SaGor",
    description: "Detect bot prefix",
    role: 0
  },

  handleEvent: async ({ event, api }) => {
    const msg = event.msg;
    if (!msg?.text) return;

    const prefix = config.prefix || "";
    if (msg.text.trim() !== prefix) return;

    try {
      api.sendMessage(
        msg.chat.id,
        `𝗖ᴏᴍᴍᴀɴᴅ ɴᴏᴛ ғᴏᴜɴᴅ!
» 𝗧ʏᴘᴇ ${prefix}help ᴛᴏ sᴇᴇ ᴀʟʟ ᴄᴏᴍᴍᴀɴᴅs`
      );
    } catch (err) {
      console.error("PREFIX EVENT ERROR:", err);
    }
  }
};