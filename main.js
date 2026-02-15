const TelegramBot = require('node-telegram-bot-api');
const config = require('./config.json');
const fs = require('fs-extra');
const path = require('path');
const cron = require('node-cron');
const axios = require('axios');
const gradient = require('gradient-string');

// Utils
require('./utils.js');
const TelegramAdapter = require('./telegram-adapter.js');

// ================= FILE PATH =================
const chatGroupsFile = path.join(__dirname, 'chatGroups.json');
const messageCountFile = path.join(__dirname, 'messageCount.json');
const userDataFile = path.join(__dirname, 'userData.json');

// ================= FILE INIT =================
if (!fs.existsSync(messageCountFile)) fs.writeFileSync(messageCountFile, JSON.stringify({}), 'utf8');
if (!fs.existsSync(chatGroupsFile)) fs.writeFileSync(chatGroupsFile, JSON.stringify([]), 'utf8');
if (!fs.existsSync(userDataFile)) fs.writeFileSync(userDataFile, JSON.stringify({}), 'utf8');

let chatGroups = JSON.parse(fs.readFileSync(chatGroupsFile, 'utf8'));
let gbanList = [];
let globalHandleButton = []; // inline button tracking

// ================= BOT INIT =================
const botToken = process.env.TELEGRAM_BOT_TOKEN || config.token;
const bot = new TelegramBot(botToken, { polling: true });

const commands = [];
let adminOnlyMode = false;
const cooldowns = new Map();

// ================= SHOW REMOTE BOT ART =================
async function showRemoteBotArt() {
    try {
        const res = await axios.get('https://raw.githubusercontent.com/SAGOR-KINGx/TG-BOT-SYSTEM-SAGOR/refs/heads/main/notification.txt');
        console.log(gradient.pastel(res.data));
    } catch (err) {
        console.log(gradient.pastel(' Failed to load remote notification'));
    }
}

// ================= GBAN FETCH =================
async function fetchGbanList() {
    try {
        const res = await axios.get('https://raw.githubusercontent.com/SAGOR-KINGx/TG-BOT-SYSTEM-SAGOR/refs/heads/main/gban.json');
        gbanList = res.data.map(u => u.ID.toString());
        logger(` Gban loaded: ${gbanList.length} users`);
    } catch (err) {
        logger(' Error fetching gban list');
    }
}
fetchGbanList();
cron.schedule('*/5 * * * *', fetchGbanList);

global.loadCommand = function(fileName) {
  try {
    const filePath = path.join(__dirname, "scripts", "cmds", fileName);

    delete require.cache[require.resolve(filePath)];
    const command = require(filePath);

    if (!command.config.role) command.config.role = 0;
    if (!command.config.cooldown) command.config.cooldown = 0;

    commands.push({
      ...command,
      config: { ...command.config, name: command.config.name.toLowerCase() }
    });

    const usePrefix = command.config.usePrefix !== false;
    const pattern = usePrefix
      ? `^${config.prefix}${command.config.name}\\b(.*)$`
      : `^${command.config.name}\\b(.*)$`;

    bot.onText(new RegExp(pattern, "i"), (msg, match) => {
      executeCommand(bot, command, msg, match);
    });

    logger(`✅ CMD Loaded → ${fileName}`);
  } catch (err) {
    logger(`❌ CMD Load Error → ${fileName}: ${err.message}`);
  }
};
// ================= COMMAND LOAD =================
fs.readdirSync('./scripts/cmds').forEach(file => {
    if (!file.endsWith('.js')) return;
    try {
        const command = require(`./scripts/cmds/${file}`);
        if (!command.config.role) command.config.role = 0;
        if (!command.config.cooldown) command.config.cooldown = 0;

        commands.push({
            ...command,
            config: { ...command.config, name: command.config.name.toLowerCase() }
        });

        const usePrefix = command.config.usePrefix !== false;
        const pattern = usePrefix
            ? `^${config.prefix}${command.config.name}\\b(.*)$`
            : `^${command.config.name}\\b(.*)$`;

        bot.onText(new RegExp(pattern, 'i'), (msg, match) => {
            executeCommand(bot, command, msg, match);
        });
    } catch (err) {
        console.error(gradient.passion(` Error loading ${file}: ${err.message}`));
    }
});

// ================= EVENT LOAD =================
fs.readdirSync('./scripts/events').forEach(file => {
    if (!file.endsWith('.js')) return;
    try {
        const eventModule = require(`./scripts/events/${file}`);
        if (typeof eventModule.handleEvent === "function") {
            bot.on('message', async (msg) => {
                try {
                    await eventModule.handleEvent({ event: { msg, body: msg.text }, api: bot });
                } catch (err) {
                    console.error(` Event Error in ${file}:`, err);
                }
            });
        }
    } catch (err) {
        console.error(gradient.passion(` Error loading event ${file}: ${err.message}`));
    }
});

// ================= CALLBACK QUERY HANDLER =================
bot.on('callback_query', async (query) => {
    const handle = globalHandleButton.find(h => h.messageID === query.message.message_id);
    if (!handle) return;

    const event = {
        threadId: query.message.chat.id,
        button: query.data
    };

    try {
        if (typeof handle.handleButton === "function") {
            await handle.handleButton({ bot, event, handleButton: handle });
        }
    } catch (err) {
        console.error(" Error in button handler:", err);
        bot.sendMessage(event.threadId, " Failed to handle button.");
    }
});

// ================= ADMIN CHECK =================
async function isUserAdmin(bot, chatId, userId) {
    try {
        const admins = await bot.getChatAdministrators(chatId);
        return admins.some(a => a.user.id === userId);
    } catch {
        return false;
    }
}

// ================= EXEC COMMAND =================
async function executeCommand(bot, command, msg, match) {
    const chatId = msg.chat.id;
    const userId = msg.from.id;

    try {
        if (gbanList.includes(userId.toString())) return bot.sendMessage(chatId, ' You are globally banned.');

        const isAdmin = await isUserAdmin(bot, chatId, userId);
        const isBotAdmin = userId === config.owner_id;

        if (adminOnlyMode && !isBotAdmin) return bot.sendMessage(chatId, ' Bot is in admin-only mode.');
        if (command.config.role === 2 && !isBotAdmin) return bot.sendMessage(chatId, ' Bot admin only command.');
        if (command.config.role === 1 && !isAdmin && !isBotAdmin) return bot.sendMessage(chatId, ' Group admin only command.');

        const cdKey = `${command.config.name}-${userId}`;
        const now = Date.now();
        const cd = (command.config.cooldown || 0) * 1000;

        if (cooldowns.has(cdKey)) {
            const last = cooldowns.get(cdKey);
            if (now < last + cd) {
                const wait = Math.ceil((last + cd - now) / 1000);
                return bot.sendMessage(chatId, ` Wait ${wait}s`);
            }
        }
        cooldowns.set(cdKey, now);

        const api = new TelegramAdapter(bot);
        const args = match[1].trim().split(/\s+/).filter(Boolean);

        await command.onStart({
            bot,
            chatId,
            args,
            userId,
            msg,
            api,
            message: { reply: t => bot.sendMessage(chatId, t, { reply_to_message_id: msg.message_id }) },
            event: {
                threadID: chatId,
                messageID: msg.message_id,
                senderID: userId,
                body: msg.text || ''
            },
            globalHandleButton
        });
    } catch (err) {
        console.error(err);
        bot.sendMessage(chatId, ` Error: ${err.message}`);
    }
}

// ================= MESSAGE COUNT + AUTO NOTIFICATION =================
bot.on('message', msg => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;

    // Message count
    const data = JSON.parse(fs.readFileSync(messageCountFile));
    if (!data[chatId]) data[chatId] = {};
    if (!data[chatId][userId]) data[chatId][userId] = 0;
    data[chatId][userId]++;
    fs.writeFileSync(messageCountFile, JSON.stringify(data, null, 2));

    if (!chatGroups.includes(chatId)) {
        chatGroups.push(chatId);
        fs.writeFileSync(chatGroupsFile, JSON.stringify(chatGroups, null, 2));
    }

    // Auto notification on first message
    if (!msg.from.is_bot) {
        const notifiedUsers = JSON.parse(fs.readFileSync(userDataFile));
        if (!notifiedUsers[userId]) {
            try {
                const startCommand = require('./scripts/cmds/start.js');
                startCommand.onStart({ bot, chatId, msg });
            } catch (err) {
                console.error(" Start command error:", err);
            }

            notifiedUsers[userId] = true;
            fs.writeFileSync(userDataFile, JSON.stringify(notifiedUsers, null, 2));
        }
    }
});

// ================= LOGGER =================
function logger(message) {
    console.log(gradient.pastel(message));
}

// ================= START =================
(async () => {
    await showRemoteBotArt();
    logger(' Bot started successfully');
    logger(` Commands loaded: ${commands.length}`);
    logger(` Owner: ${config.owner_name}`);
    logger(` Prefix: ${config.prefix}`);
})();

module.exports = bot;