// 결석 명령어
import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';
import { loadAttendance, saveAttendance } from '../utils/storage';
import * as dotenv from 'dotenv';

dotenv.config();

const ADMIN_ID = process.env.ADMIN_ID!;

export const data = new SlashCommandBuilder()
    .setName('결석')
    .setDescription('오늘 결석 처리합니다.');

export async function execute(interaction: ChatInputCommandInteraction) {
    const userId = interaction.user.id;
    const username = interaction.user.username;
    const today = new Date().toISOString().slice(0, 10);

    const data = loadAttendance();
    if (!data[userId]) data[userId] = { present: [], absent: [] };

    if (!data[userId].absent.includes(today)) {
        data[userId].absent.push(today);
        saveAttendance(data);
    }

    // 3일 연속 결석 감지
    const recent3Days: string[] = [];
    const now = new Date();

    for (let i = 0; i < 3; i++) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        recent3Days.push(d.toISOString().slice(0, 10));
    }

    const isThreeAbsent = recent3Days.every((d) =>
        data[userId].absent.includes(d)
    );

    if (isThreeAbsent) {
        await interaction.reply(`${username}님, ${today} 결석 처리됨. ❌\n⚠️ 3일 연속 결석이 감지되었습니다!`);

        const adminUser = await interaction.client.users.fetch(ADMIN_ID);
        await adminUser.send(`🚨 ${username}님이 3일 연속 결석했습니다. 조치가 필요합니다.`);
    } else {
        await interaction.reply(`${username}님, ${today} 결석 처리됨. ❌`);
    }
}

/// ------------ ///
// 결석 명령어
//     if (interaction.commandName === '결석') {
//         if (!data[userId].absent.includes(today)) {
//             data[userId].absent.push(today);
//             saveAttendance(data);
//         }
//         await interaction.reply(`${username}님, ${today} 결석 처리됨. ❌`);

//         // ✅ 3일 연속 결석 감지
//         const recent3Days: string[] = [];
//         const date = new Date();

//         for (let i = 0; i < 3; i++) {
//             const d = new Date(date);
//             d.setDate(d.getDate() - i);
//             recent3Days.push(d.toISOString().slice(0, 10));
//         }

//         const isThreeAbsents = recent3Days.every(d => data[userId].absent.includes(d));

//         if (isThreeAbsents) {
//             await interaction.reply(`${username}님, ${today} 결석 처리됨. ❌\n⚠️ 3일 연속 결석이 감지되었습니다!`);
//             const adminUser = await client.users.fetch(ADMIN_ID);
//             adminUser.send(`🚨 ${username}님이 3일 연속 결석했습니다. 조치가 필요합니다.`);
//         } else {
//             await interaction.reply(`${username}님, ${today} 결석 처리됨. ❌`);
//         }
//     }