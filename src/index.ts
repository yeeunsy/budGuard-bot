import {
    Client,
    GatewayIntentBits,
    REST,
    Routes,
    SlashCommandBuilder,
    Collection,
    ChatInputCommandInteraction,
    Interaction,
    ActivityType,
    TextChannel,
} from 'discord.js';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';
import cron from 'node-cron';

dotenv.config();

// 출석 데이터 파일 경로
const dataPath = path.join(__dirname, 'data', 'attendance.json');

// 봇 초기화
const client = new Client({ intents: [GatewayIntentBits.Guilds] });
const commands = new Collection<string, any>();

// 명령어 정의
const 출석 = new SlashCommandBuilder().setName('출석').setDescription('오늘 출석합니다.');
const 결석 = new SlashCommandBuilder().setName('결석').setDescription('오늘 결석합니다.');
const 현황 = new SlashCommandBuilder().setName('현황').setDescription('내 출결 현황을 봅니다.');

commands.set('출석', {
    data: 출석,
    execute: async (interaction: ChatInputCommandInteraction) => {
        const userId = interaction.user.id;
        const today = new Date().toISOString().slice(0, 10);

        let attendance: Record<string, { present: string[]; absent: string[] }> = {};
        if (fs.existsSync(dataPath)) {
            attendance = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
        }

        if (!attendance[userId]) {
            attendance[userId] = { present: [], absent: [] };
        }

        if (attendance[userId].present.includes(today)) {
            await interaction.reply('✅ 이미 오늘 출석하셨습니다!');
            return;
        }

        if (attendance[userId].absent.includes(today)) {
            await interaction.reply('🚫 이미 오늘 결석 처리되어 출석이 불가능합니다!');
            return;
        }

        attendance[userId].present.push(today);
        fs.writeFileSync(dataPath, JSON.stringify(attendance, null, 2));
        await interaction.reply('✅ 출석 완료!');
    },
});

commands.set('결석', {
    data: 결석,
    execute: async (interaction: ChatInputCommandInteraction) => {
        const userId = interaction.user.id;
        const today = new Date().toISOString().slice(0, 10);

        let attendance: Record<string, { present: string[]; absent: string[] }> = {};
        if (fs.existsSync(dataPath)) {
            attendance = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
        }

        if (!attendance[userId]) {
            attendance[userId] = { present: [], absent: [] };
        }

        if (attendance[userId].absent.includes(today)) {
            await interaction.reply('🚫 이미 오늘 결석 처리하셨습니다!');
            return;
        }

        if (attendance[userId].present.includes(today)) {
            await interaction.reply('✅ 이미 오늘 출석하셨기 때문에 결석할 수 없습니다!');
            return;
        }

        attendance[userId].absent.push(today);
        fs.writeFileSync(dataPath, JSON.stringify(attendance, null, 2));
        await interaction.reply('🚫 결석 처리 완료!');
    },
});

// -- 7일 연속 결석 감지 함수
function detectContinuousAbsence(attendance: Record<string, { present: string[]; absent: string[] }>) {
    const today = new Date();
    const last7Days = [...Array(7)].map((_, i) => {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        return d.toISOString().slice(0, 10);
    });

    for (const [userId, record] of Object.entries(attendance)) {
        const absentDays = record.absent;
        const is3DaysAbsent = last7Days.every(day => absentDays.includes(day));
        if (is3DaysAbsent) {

            // 관리자 채널에 알림
            const alertChannelId = process.env.ALERT_CHANNEL_ID;
            if (alertChannelId) {
                client.channels.fetch(alertChannelId).then(channel => {
                    if (channel && channel.isTextBased()) {
                        (channel as TextChannel).send(`🚨 <@${userId}> 님이 최근 7일 연속 결석했습니다.`);
                    }
                })
                .catch(err => {
                    console.error(`❗ 알림 채널 오류: ${err}`);
                });

                // 사용자에게 DM
                client.users.fetch(userId).then(user => {
                    user.send(`🚨 7일 연속 결석이 감지되었습니다. 도움이 필요하시면 언제든지 연락주세요 \n 아동 학대 신고 번호는 국번 없이 112 또는 129 입니다.`);
                }).catch(() => {
                    console.warn(`❗ ${userId}에게 DM 전송 실패`);
                });
            }
        }
    }
}

// 매일 9시 자동 결석 처리
cron.schedule('0 9 * * *', () => {
    console.log('🕘 매일 오전 9시 자동 결석 처리 시작');
    let attendance: Record<string, { present: string[]; absent: string[] }> = {};
    if (fs.existsSync(dataPath)) {
        attendance = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
    }

    const today = new Date().toISOString().slice(0, 10);

    for (const [userId, record] of Object.entries(attendance)) {
        if (
            !record.present.includes(today) &&
            !record.absent.includes(today)
        ) {
            record.absent.push(today);
        }
    }

    fs.writeFileSync(dataPath, JSON.stringify(attendance, null, 2));
    detectContinuousAbsence(attendance);
});

commands.set('현황', {
    data: 현황,
    execute: async (interaction: ChatInputCommandInteraction) => {
        const userId = interaction.user.id;
        let attendance: Record<string, { present: string[]; absent: string[] }> = {};

        if (fs.existsSync(dataPath)) {
            attendance = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
        }

        const userData = attendance[userId];
        if (!userData) {
            await interaction.reply('출석 기록이 없습니다.');
            return;
        }

        const presentDays = userData.present.length;
        const absentDays = userData.absent.length;

        await interaction.reply(`📊 출석일수: ${presentDays}일\n❌ 결석일수: ${absentDays}일`);
    },
});


// 슬래시 커맨드 등록
async function registerCommands() {
    const rest = new REST({ version: '10' }).setToken(process.env.TOKEN!);
    try {
        console.log('🛠️ 슬래시 커맨드 등록 중...');
        await rest.put(
            Routes.applicationGuildCommands(process.env.CLIENT_ID!, process.env.GUILD_ID!),
            { body: Array.from(commands.values()).map(cmd => cmd.data.toJSON()) }
        );
        console.log('✅ 슬래시 커맨드 등록 완료');
    } catch (error) {
        console.error('❌ 등록 실패:', error);
    }
}

client.once('ready', () => {
    console.log(`🤖 봇 로그인됨: ${client.user?.tag}`);
    client.user?.setPresence({
        activities: [{
            name: '출석 현황 모니터링',
            type: ActivityType.Streaming,
            url: 'https://www.twitch.tv/yeeunsy'
        }],
        status: 'online',
    });
});

client.on('interactionCreate', async (interaction: Interaction) => {
    if (!interaction.isChatInputCommand()) return;
    const command = commands.get(interaction.commandName);
    if (!command) return;
    try {
        await command.execute(interaction);
    } catch (error) {
        console.error(error);
        await interaction.reply({ content: '❗ 명령어 실행 중 오류 발생', ephemeral: true });
    }
});

registerCommands();
client.login(process.env.TOKEN!);