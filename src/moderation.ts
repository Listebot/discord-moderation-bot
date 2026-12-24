import { CaseStatus, type ModerationCase } from "@prisma/client";
import { ChatInputCommandInteraction, Client, Guild, PermissionFlagsBits as P, type PermissionResolvable } from "discord.js";
import { db } from "./db.js";
import { UserError, duration, DAY, MAX_TIMEOUT, validSnowflake, banOwned, serial, cleanReason } from "./core.js";
import { requirePermission,targetMember } from "./permissions.js";
import { getConfig,getCase,openCase,changeCase,complete,auditReason,logCase,caseEmbed } from "./cases.js";
const active=CaseStatus.ACTIVE;
const completed=CaseStatus.COMPLETED;
const review=CaseStatus.REVIEW;
const permissions:Record<string,PermissionResolvable>={ban:P.BanMembers,tempban:P.BanMembers,softban:P.BanMembers,unban:P.BanMembers,kick:P.KickMembers,timeout:P.ModerateMembers,untimeout:P.ModerateMembers,mute:P.ManageRoles,unmute:P.ManageRoles,warn:P.ModerateMembers,verbalwarn:P.ModerateMembers,voice_mute:P.MuteMembers,voice_unmute:P.MuteMembers,voice_disconnect:P.MoveMembers};
export const sanctionNames=new Set(Object.keys(permissions).filter(x=>!x.startsWith("voice_")));
export async function fetchBan(guild:Guild,id:string) {
  try{return await guild.bans.fetch({user:id,force:true});}catch(e){if(typeof e==="object"&&e!==null&&"code" in e&&e.code===10026)return null;throw e;}
}
async function closePrevious(guildId:string,userId:string,kinds:string[],actorId:string) {
  const records=await db.moderationCase.findMany({where:{guildId,userId,kind:{in:kinds},status:active}});
  for(const record of records)await changeCase(record,actorId,"REVERSED","A later authorized reversal was performed.",{status:CaseStatus.REVOKED});
}
export async function sanction(i:ChatInputCommandInteraction,kind:string) {
  if(!i.inCachedGuild())throw new UserError("This command requires a server.");
  const guild=i.guild;
  const permission=permissions[kind];
  if(!permission)throw new UserError("Unknown action.");
  requirePermission(i,permission);
  const reason=cleanReason(i.options.getString("reason",true));
  const needsConfirm=["ban","tempban","unban","kick","softban"].includes(kind);
  if(needsConfirm&&!i.options.getBoolean("confirm",true))throw new UserError("Action cancelled. Explicit confirmation is required.");
  const userId=kind==="unban"?i.options.getString("user_id",true):i.options.getUser("user",true).id;
  if(!validSnowflake(userId))throw new UserError("Invalid Discord user ID.");
  const actor=await guild.members.fetch({user:i.user.id,force:true});
  if(!actor.permissions.has(permission))throw new UserError("Your current permissions do not allow this action.");
  const member=kind==="unban"?null:await targetMember(i,userId,permission,!["warn","verbalwarn"].includes(kind));
  const bot=await guild.members.fetchMe({force:true});
  if(!bot.permissions.has(permission)&&!["warn","verbalwarn"].includes(kind))throw new UserError("Bot permission missing.");
  const config=await getConfig(guild.id);
  const kindUpper=kind.toUpperCase();
  let expiry:Date|undefined,points=0,roleId:string|undefined;
  if(kind==="tempban"||kind==="timeout") expiry=new Date(Date.now()+duration(i.options.getString("duration",true),kind==="timeout"?MAX_TIMEOUT:365*DAY));
  if(kind==="warn"){points=i.options.getInteger("points")??1;if(config.warningDays)expiry=new Date(Date.now()+config.warningDays*DAY);}
  if(kind==="verbalwarn"&&config.warningDays)expiry=new Date(Date.now()+config.warningDays*DAY);
  if(kind==="unban"&&!await fetchBan(guild,userId))throw new UserError("This user is not banned.");
  if(["ban","tempban","softban"].includes(kind)&&await fetchBan(guild,userId))throw new UserError("User is already banned.");
  if(kind==="timeout"&&(!member?.moderatable||member.isCommunicationDisabled()))throw new UserError("Target cannot be timed out or already has a timeout.");
  if(kind==="untimeout"&&(!member?.moderatable||!member.isCommunicationDisabled()))throw new UserError("Target has no removable timeout.");
  if(kind==="kick"&&!member?.kickable)throw new UserError("Target cannot be kicked.");
  if(["ban","tempban","softban"].includes(kind)&&!member?.bannable)throw new UserError("Target cannot be banned.");
  if(kind==="mute"||kind==="unmute"){
    roleId=config.muteRole??undefined;
    const role=roleId?await guild.roles.fetch(roleId):null;
    const actor=await guild.members.fetch(i.user.id);
    if(!role||role.id===guild.id||role.managed||!role.editable||(actor.id!==guild.ownerId&&actor.roles.highest.comparePositionTo(role)<=0))throw new UserError("Configure an editable dedicated mute role below your role and the bot.");
    if(kind==="mute"&&role.permissions.bitfield!==0n)throw new UserError("The mute role now grants guild permissions. Configure a safe role before using it.");
    if(kind==="mute"&&member?.roles.cache.has(role.id))throw new UserError("Member already has the mute role.");
    if(kind==="unmute"&&!member?.roles.cache.has(role.id))throw new UserError("Member does not have the configured mute role.");
  }
  if(kind.startsWith("voice_")){
    if(!member?.voice.channelId)throw new UserError("Member must be connected to voice.");
    const voice=member.voice.channel;
    if(!voice?.permissionsFor(actor)?.has(permission)||!voice.permissionsFor(bot)?.has(permission))throw new UserError("Missing voice channel permissions.");
    if(kind==="voice_mute"&&member.voice.serverMute)throw new UserError("Member is already server-muted.");
    if(kind==="voice_unmute"&&!member.voice.serverMute)throw new UserError("Member is not server-muted.");
  }
  const record=await openCase({guildId:guild.id,interactionId:i.id,userId,moderatorId:i.user.id,kind:kindUpper,reason,points,expiresAt:expiry,roleId});
  let status:CaseStatus=completed;
  try{
    const why=auditReason(record);
    switch(kind){
      case "ban":case "tempban":await guild.members.ban(userId,{reason:why});status=active;break;
      case "unban":await guild.members.unban(userId,why);await closePrevious(guild.id,userId,["BAN","TEMPBAN"],i.user.id);break;
      case "softban":await guild.members.ban(userId,{reason:why,deleteMessageSeconds:i.options.getInteger("days",true)*86400});await guild.members.unban(userId,why);break;
      case "kick":await member!.kick(why);break;
      case "timeout":await member!.disableCommunicationUntil(expiry!,why);status=active;break;
      case "untimeout":await member!.timeout(null,why);await closePrevious(guild.id,userId,["TIMEOUT"],i.user.id);break;
      case "mute":await member!.roles.add(roleId!,why);status=active;break;
      case "unmute":await member!.roles.remove(roleId!,why);{
        const records=await db.moderationCase.findMany({where:{guildId:guild.id,userId,kind:"MUTE",roleId,status:active}});
        for(const c of records)await changeCase(c,i.user.id,"REVERSED","Configured role removed.",{status:CaseStatus.REVOKED});
      }break;
      case "warn":case "verbalwarn":status=active;break;
      case "voice_mute":await member!.voice.setMute(true,why);break;
      case "voice_unmute":await member!.voice.setMute(false,why);break;
      case "voice_disconnect":await member!.voice.disconnect(why);break;
    }
  }catch{
    const uncertain=await changeCase(record,i.user.id,"ACTION_REVIEW","Action failed or result is uncertain. Check Discord before retrying.",{status:review});
    await logCase(i.client,uncertain);
    throw new UserError("Case #"+record.number+" needs review. Check the actual Discord state before retrying.");
  }
  const finished=await complete(i.client,record,status);
  await i.editReply({embeds:[caseEmbed(finished,true)],allowedMentions:{parse:[]}});
}
export async function revoke(i:ChatInputCommandInteraction,warningOnly=false) {
  if(!i.inCachedGuild())throw new UserError("Server required.");
  const record=await getCase(i.guild.id,i.options.getInteger("case",true));
  if(record.status!==active)throw new UserError("Only active cases can be revoked.");
  if(warningOnly&&!["WARN","VERBALWARN"].includes(record.kind))throw new UserError("This case is not a warning.");
  if(!warningOnly&&!i.options.getBoolean("confirm",true))throw new UserError("Confirmation required.");
  const permission=permissions[record.kind.toLowerCase()];
  if(!permission)throw new UserError("This action cannot be reversed here.");
  requirePermission(i,permission);
  const reason=cleanReason(i.options.getString("reason",true));
  const guild=i.guild;
  const actor=await guild.members.fetch({user:i.user.id,force:true});
  if(!actor.permissions.has(permission))throw new UserError("Your current permissions do not allow this action.");
  if(record.kind.includes("WARN")&&record.moderatorId!==i.user.id&&!actor.permissions.has(P.ManageGuild))throw new UserError("Only the issuer or a server manager can revoke this warning.");
  const why="Verdict revoke #"+record.number+": "+reason.slice(0,400);
  if(["BAN","TEMPBAN"].includes(record.kind)){
    const ban=await fetchBan(guild,record.userId);
    if(ban&&!banOwned(ban.reason,guild.id,record.number))throw new UserError("Current ban is not attributable to this case. Review it manually.");
    if(ban)await guild.members.unban(record.userId,why);
  }else if(record.kind==="TIMEOUT"){
    const member=await targetMember(i,record.userId,permission);
    if(member.isCommunicationDisabled()&&(!record.expiresAt||Math.abs((member.communicationDisabledUntilTimestamp??0)-record.expiresAt.getTime())>2000))throw new UserError("Current timeout does not match this case.");
    if(member.isCommunicationDisabled())await member.timeout(null,why);
  }else if(record.kind==="MUTE"){
    const member=await targetMember(i,record.userId,permission);
    if(record.roleId&&member.roles.cache.has(record.roleId)){
      const role=await guild.roles.fetch(record.roleId);
      const actor=await guild.members.fetch({user:i.user.id,force:true});
      if(!role||!role.editable||(actor.id!==guild.ownerId&&actor.roles.highest.comparePositionTo(role)<=0))throw new UserError("The original mute role is no longer manageable by you and the bot.");
      await member.roles.remove(role.id,why);
    }
  }else if(!["WARN","VERBALWARN"].includes(record.kind))throw new UserError("This action is not reversible.");
  const updated=await changeCase(record,i.user.id,"REVOKED",reason,{status:CaseStatus.REVOKED});
  // Do not send internal staff notes or reversal reasons to the member automatically.
  await logCase(i.client,updated,"case");
  await i.editReply({embeds:[caseEmbed(updated,true)],allowedMentions:{parse:[]}});
}
export async function expireCases(client:Client){
  const due=await db.moderationCase.findMany({where:{status:active,expiresAt:{lte:new Date()}},orderBy:{expiresAt:"asc"},take:100});
  for(const initial of due)await serial(initial.guildId,async()=>{
    const record=await db.moderationCase.findUnique({where:{id:initial.id}});
    if(!record||record.status!==active||!record.expiresAt||record.expiresAt.getTime()>Date.now())return;
    try{
      if(record.kind==="TEMPBAN"){
        const guild=await client.guilds.fetch(record.guildId);
        const ban=await fetchBan(guild,record.userId);
        if(ban&&!banOwned(ban.reason,guild.id,record.number)){
          const changed=await changeCase(record,"SYSTEM","EXPIRY_REVIEW","Current ban does not match the case.",{status:review});await logCase(client,changed);return;
        }
        if(ban)await guild.members.unban(record.userId,"Verdict temporary ban expired #"+record.number);
      }
      if(record.kind==="TIMEOUT"){
        const guild=await client.guilds.fetch(record.guildId);
        try{
          const member=await guild.members.fetch({user:record.userId,force:true});
          if(member.isCommunicationDisabled()){
            const changed=await changeCase(record,"SYSTEM","EXPIRY_REVIEW","A timeout is still active; possible manual extension. No platform action taken.",{status:review});await logCase(client,changed);return;
          }
        }catch(e){if(!(typeof e==="object"&&e!==null&&"code" in e&&e.code===10007))throw e;}
      }
      if(!["TEMPBAN","TIMEOUT","WARN","VERBALWARN"].includes(record.kind))return;
      const changed=await changeCase(record,"SYSTEM","EXPIRED","Scheduled case expiration.",{status:CaseStatus.EXPIRED});
      await logCase(client,changed);
    }catch{
      // No automatic reversal if Discord state is uncertain; operator review required.
      const changed=await changeCase(record,"SYSTEM","EXPIRY_REVIEW","Expiry could not be verified; check the platform state.",{status:review});await logCase(client,changed);
    }
  });
}
