module.exports = {
    config: {
        name: "start",
        description: "Send greeting message to users when they text the bot",
        author: "SaGor",  
        role: 0,
        cooldown: 0,
        usePrefix: false
    },

    onStart: async ({ bot, chatId, msg }) => {
        try {
            const welcomeMessage = 
`👋 Hello! I'm online now.

You can use commands like /song, /video, /userinfo, etc.
Type /help to see all commands.`;

            // Inline button for Bot Author
            const replyMarkup = {
                reply_markup: {
                    inline_keyboard: [
                        [
                            { text: "👑 Bot Owner: SaGor", url: "https://t.me/xxSaGorxx" }
                        ]
                    ]
                },
                reply_to_message_id: msg?.message_id || undefined
            };

            await bot.sendMessage(chatId, welcomeMessage, replyMarkup);

        } catch (err) {
            console.error("❌ Start command error:", err);
        }
    }
};