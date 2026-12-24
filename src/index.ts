import {Client,Events,GatewayIntentBits,Partials,MessageFlags} from "discord.js";
import pino from "pino";
import {env} from "./config.js";
import {db} from "./db.js";
import {dispatch,interactionGuild} from "./handlers.js";
import {expireCases} from "./moderation.js";
import {UserError,serial} from "./core.js";
const logger=pino({level:env.LOG_LEVEL});
const client=new Client({intents:[GatewayIntentBits.Guilds,GatewayIntentBits.GuildVoiceStates,GatewayIntentBits.DirectMessages,...(env.ENABLE_MESSAGE_CONTENT==="true"?[GatewayIntentBits.MessageContent]:[])],partials:[Partials.Channel]});
let timer:ReturnType<typeof setInterval>|undefined;
let ticking=false;
async function tick(){
 if(ticking)return;ticking=true;
 try{await expireCases(client);}catch{logger.error("Scheduled expiry scan failed");}finally{ticking=false;}
}
client.once(Events.ClientReady,ready=>{
 logger.info({botId:ready.user.id},"Verdict ready");
 void tick();
 timer=setInterval(()=>void tick(),30_000);
});
client.on(Events.InteractionCreate,async interaction=>{
 if(!interaction.isChatInputCommand())return;
 try{
 await interaction.deferReply(interaction.inGuild()?{flags:MessageFlags.Ephemeral}:{});
 const key=interactionGuild(interaction)??"dm:"+interaction.user.id;
 await serial(key,()=>dispatch(interaction));
 }catch(error){
 if(!(error instanceof UserError))logger.error({command:interaction.commandName,interactionId:interaction.id},"Command failed");
 const content=error instanceof UserError?error.message:"The request failed. If a moderation action may have been attempted, review its case before retrying.";
 try{if(interaction.deferred||interaction.replied)await interaction.editReply({content,embeds:[],allowedMentions:{parse:[]}});else await interaction.reply({content,flags:MessageFlags.Ephemeral,allowedMentions:{parse:[]}});}catch{logger.warn("Could not deliver interaction response");}
 }
});
client.on(Events.Error,()=>logger.error("Discord client error"));
async function shutdown(){if(timer)clearInterval(timer);client.destroy();await db.$disconnect();}
process.once("SIGINT",()=>void shutdown().then(()=>process.exit(0)));
process.once("SIGTERM",()=>void shutdown().then(()=>process.exit(0)));
try{
 await db.$connect();
 // A previous process may have crashed after sending a Discord action. Never retry blindly.
 await db.$transaction(async tx=>{
 const pending=await tx.moderationCase.findMany({where:{status:"PENDING"},select:{id:true}});
 for(const c of pending)await tx.moderationCase.update({where:{id:c.id},data:{status:"REVIEW",events:{create:{actorId:"SYSTEM",action:"STARTUP_REVIEW",details:"Previous action was interrupted; verify Discord before retrying."}}}});
 });
 await client.login(env.DISCORD_TOKEN);
}catch{logger.fatal("Startup failed; verify local configuration and database.");await shutdown();process.exitCode=1;}
