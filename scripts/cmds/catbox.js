const axios = require("axios");
const fs = require("fs-extra");
const FormData = require("form-data");
const path = require("path");

module.exports = {
  config: {
    name: "catbox",
    author: "SaGor",
    description: "Upload replied photo/video to Catbox",
    category: "Tools",
    role: 0,
    cooldown: 5,
    usePrefix: true
  },

  onStart: async ({ bot, chatId, msg }) => {
    if (!msg.reply_to_message)
      return bot.sendMessage(chatId, "❌ Reply to image/video");

    const reply = msg.reply_to_message;
    let fileId, ext;

    if (reply.photo) {
      fileId = reply.photo[reply.photo.length - 1].file_id;
      ext = ".jpg";
    } else if (reply.video) {
      fileId = reply.video.file_id;
      ext = ".mp4";
    } else {
      return bot.sendMessage(chatId, "❌ Only image/video supported");
    }

    const tempPath = path.join(__dirname, `temp${ext}`);

    try {
      const loadingMsg = await bot.sendMessage(chatId, "[███░░░░░░░] 30%");

      const steps = [
        "[██████░░░░] 60%",
        "[████████░░] 80%",
        "[██████████] 100%"
      ];

      let i = 0;
      const progressAnim = setInterval(() => {
        if (i >= steps.length) return clearInterval(progressAnim);

        bot.editMessageText(steps[i], {
          chat_id: chatId,
          message_id: loadingMsg.message_id
        });

        i++;
      }, 1500);

      const file = await bot.getFile(fileId);
      const fileUrl = `https://api.telegram.org/file/bot${bot.token}/${file.file_path}`;

      const res = await axios.get(fileUrl, { responseType: "stream" });
      const writer = fs.createWriteStream(tempPath);
      res.data.pipe(writer);

      await new Promise((r, j) => {
        writer.on("finish", r);
        writer.on("error", j);
      });

      const form = new FormData();
      form.append("reqtype", "fileupload");
      form.append("fileToUpload", fs.createReadStream(tempPath));

      const upload = await axios.post(
        "https://catbox.moe/user/api.php",
        form,
        { headers: form.getHeaders() }
      );

      clearInterval(progressAnim);
      fs.unlinkSync(tempPath);

      await bot.deleteMessage(chatId, loadingMsg.message_id);
      await bot.sendMessage(chatId, `✅ Uploaded:\n${upload.data}`);

    } catch {
      fs.existsSync(tempPath) && fs.unlinkSync(tempPath);
      bot.sendMessage(chatId, "❌ Upload failed");
    }
  }
};