// 현황 명령어
import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';
import { loadAttendance } from '../utils/storage';

export const data = new SlashCommandBuilder()
  .setName('현황')
  .setDescription('최근 출석/결석 현황을 확인합니다.');

export async function execute(interaction: ChatInputCommandInteraction) {
  const userId = interaction.user.id;
  const username = interaction.user.username;
  const today = new Date();
  const data = loadAttendance();
  const records = data[userId];

  if (!records) {
    await interaction.reply(`${username}님의 출석 기록이 없습니다.`);
    return;
  }

  const recentDays: string[] = [];

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    recentDays.push(d.toISOString().slice(0, 10));
  }

  const summary = recentDays.map((date) => {
    if (records.present.includes(date)) return `🟢 ${date}: 출석`;
    if (records.absent.includes(date)) return `🔴 ${date}: 결석`;
    return `⚪ ${date}: 기록 없음`;
  });

  await interaction.reply(`📅 최근 7일 출석 현황:\n${summary.join('\n')}`);
}

/// ------ ///
// // 현황 명령어
//     else if (interaction.commandName === '현황') {
//         const records = data[userId];
//         if (!records) {
//             await interaction.reply(`${username}님의 출석 기록이 없습니다.`);
//             return;
//         }

//         const todayDate = new Date();
//         const recentDays: string[] = [];

//         for (let i = 6; i >= 0; i--) {
//             const date = new Date(todayDate);
//             date.setDate(date.getDate() - i);
//             recentDays.push(date.toISOString().slice(0, 10));
//         }

//         const summary = recentDays.map((date) => {
//             if (records.present.includes(date)) return `🟢 ${date}: 출석`;
//             if (records.absent.includes(date)) return `🔴 ${date}: 결석`;
//             return `⚪ ${date}: 기록 없음`;
//         });

//         await interaction.reply(`📅 최근 7일 출석 현황:\n${summary.join('\n')}`);
//     }
