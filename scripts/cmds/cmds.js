const fs = require("fs-extra");
const path = require("path");

module.exports = {
  config: {
    name: "cmd",
    author: "SaGor",
    version: "4.0",
    description: "Install new command",
    category: "owner",
    role: 2,
    cooldown: 5,
    usePrefix: true
  },

  onStart: async ({ bot, chatId, args, msg }) => {
    if (args[0] !== "install")
      return bot.sendMessage(chatId,
`Usage:
cmd install example.js <code>`
      );

    try {
      const fileName = args[1];
      if (!fileName || !fileName.endsWith(".js"))
        return bot.sendMessage(chatId, "❌ File name missing (.js)");

      const code = msg.text.split(" ").slice(3).join(" ");
      if (!code)
        return bot.sendMessage(chatId, "❌ Code missing");

      const folder = path.join(process.cwd(), "scripts", "cmds");
      fs.ensureDirSync(folder);

      const filePath = path.join(folder, fileName);

      fs.writeFileSync(filePath, code);

      if (global.loadCommand)
        global.loadCommand(fileName);

      bot.sendMessage(chatId, `✅ Installed → scripts/cmds/${fileName}`);

    } catch (e) {
      bot.sendMessage(chatId, `❌ Install error:\n${e.message}`);
    }
  }
};