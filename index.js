const { Telegraf } = require('telegraf');
const admin = require('firebase-admin');

// التحقق من وجود الأسرار
if (!process.env.FIREBASE_SERVICE_ACCOUNT || !process.env.TELEGRAM_BOT_TOKEN) {
    console.error("❌ خطأ: لم يتم العثور على متغيرات البيئة في GitHub Secrets");
    process.exit(1);
}

// 1. إعداد Firebase باستخدام السر (Secret)
const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://goldarrow-43133-default-rtdb.firebaseio.com"
});

const db = admin.database();
const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);

// --- وظائف التحديث (متوافقة مع Android Models) ---

// تحديث الذهب (مثال: ذهب 21 3500)
const updateGold = async (karat, price) => {
    const ref = db.ref(`live_data/gold/${karat}k`);
    await ref.update({
        sell: parseFloat(price),
        change: "0",
        negative: false
    });
};

// تحديث العملات (مثال: عملة USD 48.5 49.0)
const updateCurrency = async (code, buy, sell) => {
    const ref = db.ref(`live_data/currencies/${code.toUpperCase()}`);
    await ref.update({
        buy: parseFloat(buy),
        sell: parseFloat(sell)
    });
};

// تحديث الفضة (مثال: فضة 925 45)
const updateSilver = async (type, price) => {
    const ref = db.ref(`live_data/silver/${type}`);
    await ref.update({
        sell: parseFloat(price)
    });
};

// --- معالجة رسائل التلجرام ---

bot.on('text', async (ctx) => {
    const text = ctx.message.text.trim();
    const args = text.split(' ');
    const command = args[0];

    try {
        if (command === 'ذهب' && args.length === 3) {
            await updateGold(args[1], args[2]);
            ctx.reply(`✅ تم تحديث الذهب عيار ${args[1]} لـ ${args[2]}`);
        } 
        else if (command === 'عملة' && args.length === 4) {
            await updateCurrency(args[1], args[2], args[3]);
            ctx.reply(`✅ تم تحديث عملة ${args[1].toUpperCase()}`);
        }
        else if (command === 'فضة' && args.length === 3) {
            await updateSilver(args[1], args[2]);
            ctx.reply(`✅ تم تحديث الفضة ${args[1]}`);
        }
    } catch (error) {
        console.error(error);
        ctx.reply("❌ حدث خطأ في البيانات المرسلة.");
    }
});

bot.launch().then(() => console.log("🚀 Bot is live and connected to Gold Arrow DB"));

// التوقف الآمن
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
