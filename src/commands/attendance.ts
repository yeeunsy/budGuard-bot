// 출석 명령어
import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';
import { loadAttendance, saveAttendance } from '../utils/storage';

export const data = new SlashCommandBuilder()
  .setName('출석')
  .setDescription('오늘 출석합니다!');

export async function execute(interaction: ChatInputCommandInteraction) {
  const userId = interaction.user.id;
  const username = interaction.user.username;
  const today = new Date().toISOString().slice(0, 10);

  const data = loadAttendance();
  if (!data[userId]) data[userId] = { present: [], absent: [] };

  if (!data[userId].present.includes(today)) {
    data[userId].present.push(today);
    saveAttendance(data);
  }

  await interaction.reply(`${username}님, ${today} 출석 완료! ✅`);
}

// if (interaction.commandName === '출석') {
//     if (!data[userId].present.includes(today)) {
//         data[userId].present.push(today);
//         saveAttendance(data);
//     }
//     await interaction.reply(`${username}님, ${today} 출석 완료! ✅`);
// }