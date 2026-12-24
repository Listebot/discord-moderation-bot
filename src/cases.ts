import { CaseStatus, type ModerationCase, type Prisma } from "@prisma/client";
import { Client, ChannelType, EmbedBuilder, PermissionFlagsBits } from "discord.js";
import { db } from "./db.js";
import { UserError, caseMarker, safeText, limitText, isAppealable } from "./core.js";
export async function getConfig(guildId: string) {
  return db.guildConfig.upsert({where:{guildId},create:{guildId},update:{}});
}
export async function getCase(guildId:string,number:number) {
  const record = await db.moderationCase.findUnique({where:{guildId_number:{guildId,number}}});
  if (!record) throw new UserError("Case not found.");
  return record;
}
type NewCase = Pick<ModerationCase,"guildId"|"interactionId"|"userId"|"moderatorId"|"kind"|"reason"> & {points?:number;expiresAt?:Date;roleId?:string};
export async function openCase(data:NewCase) {
  return db.$transaction(async tx=>{
    const config=await tx.guildConfig.upsert({where:{guildId:data.guildId},create:{guildId:data.guildId,nextCase:1},update:{nextCase:{increment:1}}});
    return tx.moderationCase.create({data:{...data,number:config.nextCase,events:{create:{actorId:data.moderatorId,action:"CREATED",details:"Action recorded before execution."}}}});
  });
}
export async function changeCase(record:ModerationCase,actorId:string,action:string,details:string,data:Prisma.ModerationCaseUpdateInput) {
  return db.moderationCase.update({where:{id:record.id},data:{...data,events:{create:{actorId,action,details}}}});
}
export function auditReason(record:ModerationCase) { return limitText(caseMarker(record.guildId,record.number)+" "+record.reason,500); }
export function caseEmbed(record:ModerationCase,staff=false) {
  const color=record.status==="REVIEW"?0xed4245:record.status==="REVOKED"||record.status==="EXPIRED"?0x95a5a6:record.kind.includes("BAN")?0xed4245:record.kind.includes("WARN")?0xfee75c:0x5865f2;
  const e=new EmbedBuilder().setColor(color).setTitle(record.kind.replaceAll("_"," ")+" • Case #"+record.number)
    .addFields({name:"Status",value:record.status,inline:true},{name:"Reason",value:limitText(safeText(record.reason),1024)||"Not specified"},{name:"Member ID",value:record.userId,inline:true},{name:"Expires",value:record.expiresAt?"<t:"+Math.floor(record.expiresAt.getTime()/1000)+":R>":"—",inline:true})
    .setTimestamp(record.createdAt).setFooter({text:"Verdict • "+record.guildId});
  if(staff)e.addFields({name:"Moderator ID",value:record.moderatorId,inline:true},{name:"Notification",value:record.notification,inline:true},{name:"Points",value:String(record.points),inline:true});
  return e;
}
export async function logCase(client:Client,record:ModerationCase,category=record.kind.toLowerCase()) {
  try {
    const config=await getConfig(record.guildId);
    const route=await db.logRoute.findUnique({where:{guildId_category:{guildId:record.guildId,category}}});
    const channelId=route?.channelId??config.logChannel;
    if(!channelId)return;
    const guild=await client.guilds.fetch(record.guildId);
    const ch=await guild.channels.fetch(channelId);
    if(!ch || ch.type!==ChannelType.GuildText || ch.permissionsFor(guild.roles.everyone)?.has(PermissionFlagsBits.ViewChannel)!==false) throw new Error("Configured channel is missing or not private.");
    // No reasons, evidence or note contents in automatic logs.
    const embed=new EmbedBuilder().setTitle("Case #"+record.number+" • "+record.kind).setColor(0x5865f2)
      .addFields({name:"Status",value:record.status},{name:"Member ID",value:record.userId,inline:true},{name:"Moderator ID",value:record.moderatorId,inline:true},{name:"Notification",value:record.notification,inline:true},{name:"Category",value:category,inline:true},{name:"Expires",value:record.expiresAt?"<t:"+Math.floor(record.expiresAt.getTime()/1000)+":F>":"—",inline:true}).setTimestamp();
    await ch.send({embeds:[embed],allowedMentions:{parse:[]}});
    await db.caseEvent.create({data:{caseId:record.id,actorId:"SYSTEM",action:"LOG_DELIVERED",details:category}}).catch(()=>undefined);
  } catch { /* Logging failure must not turn a completed sanction into a failed one. */ 
    await db.caseEvent.create({data:{caseId:record.id,actorId:"SYSTEM",action:"LOG_FAILED",details:"Configured log delivery failed."}}).catch(()=>undefined);
  }
}
export async function notify(client:Client,record:ModerationCase) {
  let notification="FAILED";
  try {
    const config=await getConfig(record.guildId);
    const user=await client.users.fetch(record.userId);
    const message=isAppealable(record.kind,record.status)?(config.locale==="es"?"Puedes apelar esta sanción usando /appeal submit. ID del servidor: ":"To appeal, use /appeal submit. Server ID: "):(config.locale==="es"?"Registro de moderación del servidor: ":"Moderation record from server: ");
    await user.send({content:message+record.guildId,embeds:[caseEmbed(record)],allowedMentions:{parse:[]}});
    notification="DELIVERED";
  } catch { /* DMs may be closed or inaccessible. */ }
  return changeCase(record,"SYSTEM","NOTIFICATION",notification,{notification});
}
export async function complete(client:Client,record:ModerationCase,status:CaseStatus,sendDM=true) {
  let updated=await changeCase(record,record.moderatorId,"ACTION_COMPLETED","Discord action or internal record completed.",{status});
  if(sendDM){try{updated=await notify(client,updated);}catch{ /* An uncertain notification must not invalidate a successful sanction. */ }}
  await logCase(client,updated);
  return updated;
}
