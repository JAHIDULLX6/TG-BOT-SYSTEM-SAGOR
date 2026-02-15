const moment = require("moment-timezone");

module.exports = {
    config: {
        name: "info",
        aliases: ["about", "ownerinfo"],
        version: "1.1.2",
        author: "SaGor",
        role: 0,
        cooldown: 5,
        description: "Displays personal info of the bot owner",
        category: "info",
        usePrefix: true
    },

    onStart: async function ({ bot, chatId, msg }) {
        try {
            const currentTime = moment
                .tz("Asia/Dhaka")
                .format("DD MMM YYYY • hh:mm:ss A");

            const infoText = `
╭━━━〔 OWNER INFO 〕━━━╮
👤 Name    : MD JAHIDUL ISLAM SAGOR
🕋 Religion: Islam
🚻 Gender  : Male
🎂 Age     : 18+
💘 Status  : Single
🎓 Work    : Student
╰━━━━━━━━━━━━━━━━━━━╯

⏰ ${currentTime}
`;

            await bot.sendMessage(chatId, infoText, {
                reply_to_message_id: msg.message_id,
                reply_markup: {
                    inline_keyboard: [
                        [
                            { text: "👑 JAHIDUL ISLAM SAGOR", url: "https://t.me/xxSaGorxx" }
                        ]
                    ]
                }
            });

        } catch (err) {
            console.error("Info command error:", err);
            bot.sendMessage(chatId, "❌ Failed to load info.");
        }
    }
};