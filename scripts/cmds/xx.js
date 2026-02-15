const axios = require("axios");
const cheerio = require("cheerio");

module.exports = {
    config: {
        name: "xx",
        aliases: ["x", "xx"],
        version: "1.0.0",
        author: "SAGOR",
        description: "Search any video using Nayan Primehub",
        category: "media",
        role: 0,
        cooldown: 5,
        usePrefix: true
    },

    onStart: async function({ bot, chatId, msg, args, api }) {
        const query = args.join(" ").trim();
        if (!query) {
            return api.sendMessage("❌ Please provide a search keyword.", chatId, {
                reply_to_message_id: msg.message_id
            });
        }

        try {
            const searchUrl = `https://nayan-primehub.vercel.app/search?q=${encodeURIComponent(query)}`;
            const res = await axios.get(searchUrl);
            const html = res.data;
            const $ = cheerio.load(html);

            // Find video links (modify selector based on site structure)
            const videoLinks = [];
            $("a.video-link").each((i, el) => {
                const url = $(el).attr("href");
                const title = $(el).text().trim() || "Video";
                if (url) videoLinks.push({ url, title });
            });

            if (videoLinks.length === 0) {
                return api.sendMessage(`❌ No videos found for "${query}".`, chatId, {
                    reply_to_message_id: msg.message_id
                });
            }

            // Pick a random video
            const video = videoLinks[Math.floor(Math.random() * videoLinks.length)];

            // Send video
            await api.sendVideo(chatId, video.url, {
                caption: `🎬 ${video.title}`,
                reply_markup: {
                    inline_keyboard: [
                        [{ text: "🔗 Bot Owner", url: "https://t.me/xxSaGorxx" }]
                    ]
                },
                reply_to_message_id: msg.message_id
            });

        } catch (err) {
            console.error("❌ Video search error:", err);
            return api.sendMessage("❌ Failed to search video.", chatId, {
                reply_to_message_id: msg.message_id
            });
        }
    }
};