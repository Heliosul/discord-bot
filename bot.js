const { Client, GatewayIntentBits, EmbedBuilder, ActivityType } = require("discord.js");
const { status } = require("minecraft-server-util");
const http = require("http");
require("dotenv").config();

// Server HTTP necesar pentru cPanel Node.js App
const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
    res.writeHead(200);
    res.end("Bot activ");
}).listen(PORT, () => {
    console.log(`HTTP server pornit pe portul ${PORT}`);
});

const TOKEN = process.env.DISCORD_TOKEN;
const MC_HOST = "mc.nocturnevibes.com";
const MC_PORT = 25565;

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] });

async function getMCStatus() {
    try {
        const result = await status(MC_HOST, MC_PORT, { timeout: 5000 });
        return {
            online: true,
            players_online: result.players.online,
            players_max: result.players.max,
            version: result.version.name,
            latency: result.roundTripLatency,
        };
    } catch (e) {
        return { online: false, error: e.message };
    }
}

async function updateBotStatus() {
    const data = await getMCStatus();
    if (data.online) {
        client.user.setActivity(`${data.players_online}/${data.players_max} jucatori`, { type: ActivityType.Watching });
    } else {
        client.user.setActivity("Server offline", { type: ActivityType.Watching });
    }
}

client.once("ready", () => {
    console.log(`Bot pornit: ${client.user.tag}`);
    updateBotStatus();
    setInterval(updateBotStatus, 60 * 1000);
});

client.on("messageCreate", async (message) => {
    if (message.author.bot) return;

    if (message.content === "!status") {
        const data = await getMCStatus();
        const embed = new EmbedBuilder()
            .setTitle("NocturneVibes MC - Status")
            .setColor(data.online ? 0x00ff00 : 0xff0000);

        if (data.online) {
            embed
                .addFields(
                    { name: "Status", value: "🟢 Online", inline: true },
                    { name: "Jucatori", value: `${data.players_online}/${data.players_max}`, inline: true },
                    { name: "Versiune", value: data.version, inline: true },
                    { name: "Latenta", value: `${data.latency} ms`, inline: true },
                    { name: "IP", value: `\`${MC_HOST}\``, inline: true },
                    { name: "Port", value: `\`${MC_PORT}\``, inline: true }
                );
        } else {
            embed.addFields(
                { name: "Status", value: "🔴 Offline", inline: true },
                { name: "Eroare", value: data.error || "Necunoscuta", inline: false }
            );
        }

        message.channel.send({ embeds: [embed] });
    }

    if (message.content === "!playeri") {
        const data = await getMCStatus();
        if (data.online) {
            message.channel.send(`Sunt **${data.players_online}/${data.players_max}** jucatori activi pe \`${MC_HOST}\`!`);
        } else {
            message.channel.send(`Serverul \`${MC_HOST}\` este **offline** momentan.`);
        }
    }
});

client.login(TOKEN);
