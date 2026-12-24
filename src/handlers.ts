import {AppealStatus,CaseStatus,type ModerationCase,type Prisma} from "@prisma/client";
import {ChatInputCommandInteraction,ChannelType,EmbedBuilder,PermissionFlagsBits as P} from "discord.js";
import {db} from "./db.js";
import {getConfig,getCase,openCase,changeCase,complete,logCase,caseEmbed,auditReason} from "./cases.js";
import {sanction,sanctionNames,revoke} from "./moderation.js";
import {requirePermission,requireFreshPermission} from "./permissions.js";
import {UserError,limitText,safeText,validSnowflake,cleanReason,disciplinaryKinds,isAppealable,pageOffset,canBulkDelete} from "./core.js";
import {commands} from "./commands.js";
import {extraCommands} from "./extra-commands.js";
import {env} from "./config.js";
const repo="https://github.com/Listebot/discord-moderation-bot";
const staff=P.ModerateMembers;
const active=CaseStatus.ACTIVE;
const answer=async(i:ChatInputCommandInteraction,content:string)=>{await i.editReply({content:limitText(content),allowedMentions:{parse:[]}});};
const lines=(xs:string[])=>xs.length?xs.join("\n"):"No records found.";
const caseLine=(c:ModerationCase)=>"#"+c.number+" • "+c.kind+" • "+c.status+" • "+c.userId+" • "+c.createdAt.toISOString().slice(0,10);
function guildRequired(i:ChatInputCommandInteraction){if(!i.inCachedGuild())throw new UserError("This action requires a server.");return i.guild;}
const n=(i:ChatInputCommandInteraction)=>i.options.getInteger("case",true);
const id=(i:ChatInputCommandInteraction)=>i.options.getString("id",true);
const sub=(i:ChatInputCommandInteraction)=>i.options.getSubcommand();
const reason=(i:ChatInputCommandInteraction)=>cleanReason(i.options.getString("reason",true));
const target=(i:ChatInputCommandInteraction)=>i.options.getUser("user",true).id;
export function interactionGuild(i:ChatInputCommandInteraction){
 if(i.guildId)return i.guildId;
 if(i.commandName==="appeal"){const server=i.options.getString("server");if(server&&validSnowflake(server))return server;}
 return null;
}
async function info(i:ChatInputCommandInteraction):Promise<boolean>{
 let text:string|undefined;
 switch(i.commandName){
 case "help":text="**Verdict — commands**\n"+[...commands,...extraCommands].map(c=>"/"+c.name).join(" · ")+"\nFull reference: "+repo+"/blob/main/docs/COMMANDS.md";break;
 case "faq":text="**Frequently asked questions**\n**What is a case?** A numbered disciplinary record.\n**Can warnings expire?** Yes, if configured.\n**How do I appeal?** Use /appeal submit with your case number; in DMs also provide the server ID. Global commands must be registered for DM access.\n**Why did an action fail?** Check permissions, role hierarchy and case status.\n**Open source?** MIT; retain copyright and license notices.\n"+repo+"/blob/main/docs/FAQ.md";break;
 case "botinfo":{
 const embed=new EmbedBuilder().setTitle("Verdict • Discord Moderation").setDescription("Moderation without compromise. Justice with accountability.").setColor(0x5865f2).addFields({name:"Version",value:"0.1.0-alpha.1",inline:true},{name:"License",value:"MIT",inline:true},{name:"Developer",value:"Listebot",inline:true},{name:"Cached servers",value:String(i.client.guilds.cache.size),inline:true},{name:"Project",value:repo}).setFooter({text:"Alpha • Independent of Discord"});
 await i.editReply({embeds:[embed]});return true;
 }
 case "ping":text="Gateway heartbeat: "+i.client.ws.ping+" ms";break;
 case "uptime":text="Process uptime: "+Math.floor(process.uptime()/60)+" minutes.";break;
 case "status":await db.$queryRaw`SELECT 1`;text="Gateway: "+(i.client.isReady()?"ready":"not ready")+"\nDatabase: reachable\nVersion: alpha (not production-certified).";break;
 case "invite":text="Install with least privilege, then grant only feature-specific permissions in your server: https://discord.com/oauth2/authorize?client_id="+env.DISCORD_CLIENT_ID+"&scope=bot%20applications.commands&permissions=0";break;
 case "privacy":text=repo+"/blob/main/PRIVACY.md";break;
 case "terms":text=repo+"/blob/main/TERMS.md";break;
 case "changelog":text=repo+"/blob/main/CHANGELOG.md";break;
 case "support":case "reportbug":case "suggest":text="Open a non-sensitive issue: "+repo+"/issues/new/choose\nNever include tokens, private evidence or member records.";break;
 case "rules":{const g=guildRequired(i);text=(await getConfig(g.id)).rules??"Rules have not been configured.";break;}
 case "serverinfo":{const g=guildRequired(i);text="**"+safeText(g.name)+"**\nID: "+g.id+"\nMembers: "+g.memberCount+"\nCreated: "+g.createdAt.toISOString().slice(0,10);break;}
 case "userinfo":{const u=i.options.getUser("user",true);text="**"+safeText(u.username)+"**\nID: "+u.id+"\nAccount created: "+u.createdAt.toISOString().slice(0,10);break;}
 case "modinfo":{await requireFreshPermission(i,staff);const g=guildRequired(i);text="Recorded actions: "+await db.moderationCase.count({where:{guildId:g.id,moderatorId:target(i)}});break;}
 }
 if(text===undefined)return false;await answer(i,text);return true;
}
async function history(i:ChatInputCommandInteraction){
 const guild=guildRequired(i);
 const own=i.commandName==="myhistory";
 if(!own)await requireFreshPermission(i,staff);
 const userId=own?i.user.id:target(i);
 const warning=i.commandName==="warnings"||i.commandName==="discipline";
 const where:Prisma.ModerationCaseWhereInput={guildId:guild.id,userId,kind:{in:i.commandName==="warnings"?["WARN","VERBALWARN"]:[...disciplinaryKinds]}};
 const page=i.options.getInteger("page")??1;
 const records=await db.moderationCase.findMany({where,orderBy:[{createdAt:"desc"},{number:"desc"}],skip:pageOffset(page),take:10});
 const result=await db.moderationCase.aggregate({where:{guildId:guild.id,userId,status:active,kind:{in:["WARN","VERBALWARN"]},OR:[{expiresAt:null},{expiresAt:{gt:new Date()}}]},_sum:{points:true},_count:true});
 await answer(i,(warning?"Active warnings: "+result._count+" • Points: "+(result._sum.points??0)+"\n":"")+"**Recent cases • page "+page+"**\n"+lines(records.map(caseLine)));
}
async function caseCommand(i:ChatInputCommandInteraction){
 await requireFreshPermission(i,staff);const guild=guildRequired(i);const action=sub(i);
 if(action==="revoke"){await revoke(i);return;}
 if(action==="list"||action==="search"||action==="review"){
 const page=i.options.getInteger("page")??1;
 const records=await db.moderationCase.findMany({where:{guildId:guild.id,...(action==="search"?{userId:target(i)}:action==="review"?{status:CaseStatus.REVIEW}:{})},orderBy:[{createdAt:"desc"},{number:"desc"}],skip:pageOffset(page),take:10});
 await answer(i,"**Cases • page "+page+"**\n"+lines(records.map(caseLine)));return;
 }
 const record=await getCase(guild.id,n(i));
 if(action==="reason"){
 if(record.moderatorId!==i.user.id&&!i.memberPermissions?.has(P.ManageGuild))throw new UserError("Only the issuing moderator or server manager may edit a reason.");
 const updated=await changeCase(record,i.user.id,"REASON_UPDATED","Previous: "+record.reason+" | New: "+reason(i),{reason:reason(i)});
 await logCase(i.client,updated,"case");
 await i.editReply({embeds:[caseEmbed(updated,true)]});return;
 }
 if(action==="events"){
 const events=await db.caseEvent.findMany({where:{caseId:record.id},orderBy:{createdAt:"desc"},take:12});
 await answer(i,lines(events.map(e=>e.createdAt.toISOString()+" • "+e.action+" • "+e.actorId+" • "+safeText(e.details))));return;
 }
 await i.editReply({embeds:[caseEmbed(record,true)]});
}
async function evidence(i:ChatInputCommandInteraction){
 await requireFreshPermission(i,staff);const g=guildRequired(i);const c=await getCase(g.id,n(i));const action=sub(i);
 if(action==="view"){
 const records=await db.evidence.findMany({where:{caseId:c.id,removedAt:null},take:10,orderBy:{createdAt:"desc"}});
 await answer(i,lines(records.map(e=>e.id+" • "+safeText(e.label)+" • <"+e.url+">")));return;
 }
 if(action==="add"){
 let url:URL;try{url=new URL(i.options.getString("url",true));}catch{throw new UserError("Provide a valid HTTPS URL.");}
 if(url.protocol!=="https:"||url.username||url.password||/[<>\s]/.test(url.href))throw new UserError("Only HTTPS links without embedded credentials are permitted.");
 await db.$transaction(async tx=>{
 const e=await tx.evidence.create({data:{caseId:c.id,actorId:i.user.id,url:url.href,label:i.options.getString("label",true)}});
 await tx.caseEvent.create({data:{caseId:c.id,actorId:i.user.id,action:"EVIDENCE_ADDED",details:"Evidence "+e.id}});
 });
 await answer(i,"Evidence link added to case #"+c.number+". Links are not downloaded or archived.");return;
 }
 const changed=await db.$transaction(async tx=>{
 const out=await tx.evidence.updateMany({where:{id:id(i),caseId:c.id,removedAt:null},data:{removedAt:new Date()}});
 if(out.count)await tx.caseEvent.create({data:{caseId:c.id,actorId:i.user.id,action:"EVIDENCE_REMOVED",details:"Evidence "+id(i)}});
 return out.count;
 });
 if(!changed)throw new UserError("Evidence not found.");
 await answer(i,"Evidence removed from active view; audit retained.");
}
async function notes(i:ChatInputCommandInteraction){
 await requireFreshPermission(i,staff);const g=guildRequired(i);const action=sub(i);
 if(action==="add"){
 const note=await db.staffNote.create({data:{guildId:g.id,userId:target(i),actorId:i.user.id,body:i.options.getString("body",true)}});
 await answer(i,"Private note added: "+note.id);return;
 }
 if(action==="list"){
 const records=await db.staffNote.findMany({where:{guildId:g.id,userId:target(i),removedAt:null},orderBy:{createdAt:"desc"},take:10});
 await answer(i,lines(records.map(e=>e.id+" • "+e.actorId+" • "+safeText(e.body))));return;
 }
 const out=await db.staffNote.updateMany({where:{id:id(i),guildId:g.id,removedAt:null,...(!i.memberPermissions?.has(P.ManageGuild)?{actorId:i.user.id}:{})},data:{removedAt:new Date()}});
 if(!out.count)throw new UserError("Note not found or removal not authorized.");
 await answer(i,"Note removed from active view.");
}
async function appeals(i:ChatInputCommandInteraction){
 const action=sub(i),guildId=interactionGuild(i);
 if(!guildId)throw new UserError("Provide the server ID when appealing in direct messages.");
 const own=["submit","status","withdraw"].includes(action);
 if(!own){guildRequired(i);await requireFreshPermission(i,P.BanMembers);}
 if(action==="submit"){
 const c=await db.moderationCase.findFirst({where:{guildId,number:n(i),userId:i.user.id}});
 if(!c)throw new UserError("Case not found.");
 if(!isAppealable(c.kind,c.status))throw new UserError("This case is not currently appealable.");
 const existing=await db.appeal.findFirst({where:{caseId:c.id,userId:i.user.id,status:{in:["SUBMITTED","REVIEWING","ACCEPTED","DENIED"]}}});
 if(existing)throw new UserError("This case already has an active or decided appeal: "+existing.id);
 const a=await db.$transaction(async tx=>{
 const a=await tx.appeal.create({data:{caseId:c.id,userId:i.user.id,statement:i.options.getString("statement",true)}});
 await tx.caseEvent.create({data:{caseId:c.id,actorId:i.user.id,action:"APPEAL_SUBMITTED",details:a.id}});
 return a;});
 await logCase(i.client,c,"appeal");await answer(i,"Appeal submitted: "+a.id);return;
 }
 if(action==="list"){
 const list=await db.appeal.findMany({where:{record:{guildId},status:{in:["SUBMITTED","REVIEWING"]}},include:{record:true},orderBy:{createdAt:"asc"},take:15});
 await answer(i,lines(list.map(a=>a.id+" • Case #"+a.record.number+" • "+a.status)));return;
 }
 const a=await db.appeal.findFirst({where:{id:id(i),record:{guildId},...(own?{userId:i.user.id}:{})},include:{record:true}});
 if(!a)throw new UserError("Appeal not found.");
 if(action==="status"){await answer(i,"Appeal "+a.id+" • "+a.status+"\nCase #"+a.record.number+(a.decision?"\nDecision: "+safeText(a.decision):""));return;}
 if(!["SUBMITTED","REVIEWING"].includes(a.status))throw new UserError("Appeal is already closed.");
 if(!own&&(a.record.moderatorId===i.user.id||a.userId===i.user.id))throw new UserError("You cannot review a case you issued or your own appeal.");
 if(!own&&a.reviewerId&&a.reviewerId!==i.user.id&&!i.memberPermissions?.has(P.ManageGuild))throw new UserError("Appeal is assigned to another reviewer.");
 const status:AppealStatus=action==="withdraw"?"WITHDRAWN":action==="review"?"REVIEWING":action==="accept"?"ACCEPTED":"DENIED";
 const decision=["accept","deny"].includes(action)?reason(i):undefined;
 await db.$transaction(async tx=>{
 const result=await tx.appeal.updateMany({where:{id:a.id,status:a.status,reviewerId:a.reviewerId},data:{status,...(!own?{reviewerId:i.user.id}:{}),...(decision?{decision}:{})}});
 if(result.count!==1)throw new UserError("Appeal changed. Reload its status before continuing.");
 await tx.caseEvent.create({data:{caseId:a.caseId,actorId:i.user.id,action:"APPEAL_"+status,details:a.id+(decision?" • "+decision:"")}});
 });
 await logCase(i.client,a.record,"appeal");
 if(decision){try{const u=await i.client.users.fetch(a.userId);await u.send({content:limitText("Appeal "+a.id+" • "+status+"\n"+safeText(decision)+(status==="ACCEPTED"?"\nA separate moderation action is required to reverse the sanction.":"")),allowedMentions:{parse:[]}});}catch{await db.caseEvent.create({data:{caseId:a.caseId,actorId:"SYSTEM",action:"APPEAL_DM_FAILED",details:a.id}});}}
 await answer(i,action==="review"?"**Appeal "+a.id+"**\n"+safeText(a.statement):"Appeal updated: "+status+(status==="ACCEPTED"?". Use /case revoke separately if appropriate.":""));
}
async function config(i:ChatInputCommandInteraction){
 await requireFreshPermission(i,P.ManageGuild);const g=guildRequired(i);
 if(i.commandName==="setup"){await answer(i,"**Setup**\n1. /config logs: choose a private staff text channel.\n2. /config mute: choose a dedicated zero-permission role; set channel denies manually.\n3. /config warnings: set warning expiration.\n4. /config language and /config rules.\n5. Test permissions and moderation in a private server.");return;}
 const action=sub(i);const c=await getConfig(g.id);
 if(action==="view"){await answer(i,"Default log: "+(c.logChannel??"not set")+"\nMute role: "+(c.muteRole??"not set")+"\nWarning expiry days: "+c.warningDays+"\nNotification language: "+c.locale+"\nRules: "+(c.rules?safeText(c.rules):"not set"));return;}
 if(action==="logs"){
 const ch=await g.channels.fetch(i.options.getChannel("channel",true).id);
 const bot=await g.members.fetchMe();
 if(!ch||ch.type!==ChannelType.GuildText||ch.permissionsFor(g.roles.everyone)?.has(P.ViewChannel)!==false||!ch.permissionsFor(bot)?.has([P.ViewChannel,P.SendMessages,P.EmbedLinks]))throw new UserError("Choose a private text channel visible to the bot with send and embed permissions.");
 const category=i.options.getString("category");
 if(category&&category!=="moderation")await db.logRoute.upsert({where:{guildId_category:{guildId:g.id,category}},create:{guildId:g.id,category,channelId:ch.id},update:{channelId:ch.id}});
 else await db.guildConfig.update({where:{guildId:g.id},data:{logChannel:ch.id}});
 }else if(action==="mute"){
 const role=await g.roles.fetch(i.options.getRole("role",true).id);
 const actor=await g.members.fetch(i.user.id);
 if(!role||role.id===g.id||role.managed||!role.editable||role.permissions.bitfield!==0n||(actor.id!==g.ownerId&&actor.roles.highest.comparePositionTo(role)<=0))throw new UserError("Use a dedicated role with no guild permissions, below both you and the bot.");
 await db.guildConfig.update({where:{guildId:g.id},data:{muteRole:role.id}});
 }else if(action==="warnings")await db.guildConfig.update({where:{guildId:g.id},data:{warningDays:i.options.getInteger("days",true)}});
 else if(action==="rules")await db.guildConfig.update({where:{guildId:g.id},data:{rules:i.options.getString("content",true)}});
 else if(action==="language")await db.guildConfig.update({where:{guildId:g.id},data:{locale:i.options.getString("locale",true)}});
 await answer(i,action==="mute"?"Mute role saved. Role mute requires correctly configured channel permission overwrites; it is not a native timeout.":"Configuration saved.");
}
async function stats(i:ChatInputCommandInteraction){
 await requireFreshPermission(i,staff);const g=guildRequired(i),action=sub(i);
 const rows=await db.moderationCase.groupBy({by:["kind","status"],where:{guildId:g.id,...(action==="user"?{userId:target(i)}:action==="moderator"?{moderatorId:target(i)}:{})},_count:{_all:true}});
 await answer(i,"**Moderation statistics**\n"+lines(rows.map(r=>r.kind+" / "+r.status+": "+r._count._all)));
}
async function channelAction(i:ChatInputCommandInteraction){
 const g=guildRequired(i);const purge=i.commandName==="purge";const permission=purge?P.ManageMessages:P.ManageChannels;
 await requireFreshPermission(i,permission);
 if(!i.channelId)throw new UserError("Channel required.");
 const ch=await g.channels.fetch(i.channelId);
 if(!ch||ch.type!==ChannelType.GuildText)throw new UserError("Use a standard server text channel.");
 const bot=await g.members.fetchMe(),actor=await g.members.fetch(i.user.id);
 if(!ch.permissionsFor(actor)?.has(permission)||!ch.permissionsFor(bot)?.has(purge?[P.ManageMessages,P.ReadMessageHistory,P.ViewChannel]:[P.ManageChannels,P.ViewChannel]))throw new UserError("Missing channel permissions.");
 if(purge&&!i.options.getBoolean("confirm",true))throw new UserError("Confirmation required.");
 const filter=purge?sub(i):"slowmode";
 if(filter==="images"&&env.ENABLE_MESSAGE_CONTENT!=="true")throw new UserError("Attachment filtering requires the Message Content intent. Enable it only if permitted and necessary.");
 const record=await openCase({guildId:g.id,userId:purge&&filter==="user"?target(i):i.user.id,moderatorId:i.user.id,interactionId:i.id,kind:purge?"PURGE":"SLOWMODE",reason:"Channel "+ch.id+" • "+filter});
 let result:string;
 try{
 if(purge){
 const messages=await ch.messages.fetch({limit:i.options.getInteger("count",true)});
 const selected=messages.filter(m=>!m.pinned&&canBulkDelete(m.createdTimestamp)&&(filter==="all"||(filter==="user"&&m.author.id===target(i))||(filter==="bots"&&m.author.bot)||(filter==="images"&&m.attachments.some(a=>a.contentType?.startsWith("image/")===true))));
 const deleted=selected.size?await ch.bulkDelete(selected,true):null;
 result="Deleted "+(deleted?.size??0)+" message(s); pinned and older messages are excluded.";
 }else{const seconds=i.options.getInteger("seconds",true);await ch.setRateLimitPerUser(seconds,auditReason(record));result="Slowmode set to "+seconds+" seconds.";}
 }catch{
 const updated=await changeCase(record,i.user.id,"ACTION_REVIEW","Channel action failed or uncertain.",{status:CaseStatus.REVIEW});await logCase(i.client,updated);throw new UserError("Channel action needs review. Case #"+record.number);
 }
 const updated=await changeCase(record,i.user.id,"CHANNEL_RESULT",result,{status:CaseStatus.COMPLETED});await logCase(i.client,updated);
 await answer(i,result+" Case #"+record.number);
}
export async function dispatch(i:ChatInputCommandInteraction){
 if(await info(i))return;
 const name=i.commandName;
 if(sanctionNames.has(name)){await sanction(i,name);return;}
 if(name==="voice"){await sanction(i,"voice_"+sub(i));return;}
 if(name==="unwarn"){await revoke(i,true);return;}
 if(["history","myhistory","warnings","discipline"].includes(name)){await history(i);return;}
 if(name==="case"){await caseCommand(i);return;}
 if(name==="evidence"){await evidence(i);return;}
 if(name==="note"){await notes(i);return;}
 if(name==="appeal"){await appeals(i);return;}
 if(name==="config"||name==="setup"){await config(i);return;}
 if(name==="stats"){await stats(i);return;}
 if(name==="purge"||name==="slowmode"){await channelAction(i);return;}
 throw new UserError("Command not implemented.");
}
